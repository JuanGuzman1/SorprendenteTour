const { randomUUID } = require("node:crypto");
const { DynamoDBClient, GetItemCommand, UpdateItemCommand } = require("@aws-sdk/client-dynamodb");
const { SecretsManagerClient, GetSecretValueCommand } = require("@aws-sdk/client-secrets-manager");
const { SESClient, SendEmailCommand } = require("@aws-sdk/client-ses");
const { createNotificationHandler } = require("./notifications");
const dynamo = new DynamoDBClient({ region: process.env.REGION });
const secrets = new SecretsManagerClient({ region: process.env.REGION });
const ses = new SESClient({ region: process.env.REGION });
const table = process.env.CHECKOUT_TABLE;
let cachedSettings, settingsTime = 0;
async function getSettings() {
  if (cachedSettings && Date.now() - settingsTime < 120000) return cachedSettings;
  const result = await secrets.send(new GetSecretValueCommand({ SecretId: process.env.CHECKOUT_SETTINGS_SECRET_ARN }));
  cachedSettings = JSON.parse(result.SecretString || "{}"); settingsTime = Date.now();
  return cachedSettings;
}
const store = {
  async get(id) {
    const result = await dynamo.send(new GetItemCommand({ TableName: table, Key: { id: { S: id } }, ConsistentRead: true }));
    return result.Item && Object.fromEntries(Object.entries(result.Item).map(([key,value]) => [key,value.N !== undefined ? Number(value.N) : value.S]));
  },
  async claim(id, channel) {
    const claim = randomUUID(), now = Math.floor(Date.now() / 1000);
    try {
      await dynamo.send(new UpdateItemCommand({
        TableName: table, Key: { id: { S: id } },
        UpdateExpression: "SET #status = :sending, #claim = :claim, #lease = :lease",
        ConditionExpression: "#paid = :paid AND (attribute_not_exists(#status) OR #status <> :sent) AND (attribute_not_exists(#lease) OR #lease < :now)",
        ExpressionAttributeNames: { "#status": channel + "Status", "#claim": channel + "Claim", "#lease": channel + "Lease", "#paid": "status" },
        ExpressionAttributeValues: { ":sending": { S:"SENDING" }, ":sent": { S:"SENT" }, ":claim": { S:claim }, ":lease": { N:String(now + 120) }, ":now": { N:String(now) }, ":paid": { S:"APPROVED" } },
      }));
      return claim;
    } catch (error) { if (error.name === "ConditionalCheckFailedException") return null; throw error; }
  },
  async markSent(id, channel, claim, messageId) {
    await dynamo.send(new UpdateItemCommand({
      TableName: table, Key: { id: { S:id } },
      UpdateExpression: "SET #status = :sent, #message = :message REMOVE #lease, #claim",
      ConditionExpression: "#claim = :claim",
      ExpressionAttributeNames: { "#status": channel + "Status", "#message": channel + "MessageId", "#lease": channel + "Lease", "#claim": channel + "Claim" },
      ExpressionAttributeValues: { ":sent": { S:"SENT" }, ":message": { S:messageId }, ":claim": { S:claim } },
    }));
  },
  async release(id, channel, claim) {
    await dynamo.send(new UpdateItemCommand({
      TableName: table, Key: { id: { S:id } }, UpdateExpression: "SET #status = :pending REMOVE #lease, #claim", ConditionExpression: "#claim = :claim",
      ExpressionAttributeNames: { "#status": channel + "Status", "#lease": channel + "Lease", "#claim": channel + "Claim" },
      ExpressionAttributeValues: { ":pending": { S:"PENDING" }, ":claim": { S:claim } },
    }));
  },
  async markDisabled(id, channel) {
    try {
      await dynamo.send(new UpdateItemCommand({
        TableName: table, Key: { id: { S:id } }, UpdateExpression: "SET #status = :disabled", ConditionExpression: "#status <> :sent",
        ExpressionAttributeNames: { "#status": channel + "Status" }, ExpressionAttributeValues: { ":disabled": { S:"DISABLED" }, ":sent": { S:"SENT" } },
      }));
    } catch (error) { if (error.name !== "ConditionalCheckFailedException") throw error; }
  },
};
async function sendEmail(mail) {
  const result = await ses.send(new SendEmailCommand({
    Source: mail.from, Destination: { ToAddresses: [mail.to] }, ReplyToAddresses: [mail.replyTo],
    Message: { Subject: { Data:mail.subject, Charset:"UTF-8" }, Body: { Text:{ Data:mail.text, Charset:"UTF-8" }, Html:{ Data:mail.html, Charset:"UTF-8" } } },
  }));
  if (!result.MessageId) throw new Error("EMAIL_NOT_ACCEPTED");
  return { id:result.MessageId };
}
async function sendWhatsApp(message) {
  const response = await fetch("https://graph.facebook.com/" + message.apiVersion + "/" + message.phoneNumberId + "/messages", {
    method:"POST", signal:AbortSignal.timeout(10000),
    headers:{ Authorization:"Bearer " + message.accessToken, "Content-Type":"application/json" }, body:JSON.stringify(message.body),
  });
  if (!response.ok) throw new Error("WHATSAPP_NOT_ACCEPTED");
  const result = await response.json();
  if (!result.messages?.[0]?.id) throw new Error("WHATSAPP_NOT_ACCEPTED");
  return { id:result.messages[0].id };
}
exports.handler = createNotificationHandler({ store, getSettings, sendEmail, sendWhatsApp, log: details => console.error("Order notification requires retry", details) });
