const { randomUUID } = require("node:crypto");
const { CognitoJwtVerifier } = require("aws-jwt-verify");
let verifier;
function createAdminVerifier({ userPoolId, clientId, group = "QuotationAdmins" }) {
  return CognitoJwtVerifier.create({ userPoolId, clientId, tokenUse: "id", groups: [group] });
}
async function authorizeAdmin(token) {
  if (typeof token !== "string" || token.length > 10000 || !process.env.QUOTE_USER_POOL_ID || !process.env.QUOTE_CLIENT_ID) throw new Error("ADMIN_REQUIRED");
  verifier = verifier || createAdminVerifier({ userPoolId: process.env.QUOTE_USER_POOL_ID, clientId: process.env.QUOTE_CLIENT_ID, group: process.env.QUOTE_ADMIN_GROUP || "QuotationAdmins" });
  try { return await verifier.verify(token); } catch { throw new Error("ADMIN_REQUIRED"); }
}
function quoteStore(dynamo, table, encode, decode) {
  const { GetItemCommand, PutItemCommand, UpdateItemCommand, QueryCommand } = require("@aws-sdk/client-dynamodb");
  const key = id => ({ id: { S: id } });
  return {
    async get(id) {
      if (typeof id !== "string" || !/^ST-[A-F0-9]{20}$/.test(id)) return null;
      const row = await dynamo.send(new GetItemCommand({ TableName: table, Key: key(id), ConsistentRead: true })); return decode(row.Item);
    },
    async create(row) { await dynamo.send(new PutItemCommand({ TableName: table, Item: encode(row), ConditionExpression: "attribute_not_exists(id)" })); },
    async list(nextToken) {
      let cursor;
      if (nextToken) { if (nextToken.length > 2000) throw new Error("INVALID_CURSOR"); try { cursor = JSON.parse(Buffer.from(nextToken, "base64url").toString("utf8")); } catch { throw new Error("INVALID_CURSOR"); } }
      const page = await dynamo.send(new QueryCommand({ TableName: table, IndexName: "byCreatedAt", KeyConditionExpression: "recordType = :type", ExpressionAttributeValues: { ":type": { S: "QUOTE" } }, ScanIndexForward: false, Limit: 20, ...(cursor ? { ExclusiveStartKey: cursor } : {}) }));
      return { items: (page.Items || []).map(decode), nextToken: page.LastEvaluatedKey ? Buffer.from(JSON.stringify(page.LastEvaluatedKey)).toString("base64url") : null };
    },
    async throttle(emailHash, now) {
      const hour = Math.floor(now / 3600000);
      try { await dynamo.send(new UpdateItemCommand({ TableName: table, Key: key("RATE-" + emailHash + "-" + hour), UpdateExpression: "SET #ttl = :ttl ADD #count :one", ConditionExpression: "attribute_not_exists(#count) OR #count < :max", ExpressionAttributeNames: { "#ttl": "ttl", "#count": "count" }, ExpressionAttributeValues: { ":ttl": { N: String(Math.floor(now / 1000) + 86400) }, ":one": { N: "1" }, ":max": { N: "5" } } })); }
      catch (error) { if (error.name === "ConditionalCheckFailedException") throw new Error("QUOTE_RATE_LIMIT"); throw error; }
    },
    async claim(id, channel) {
      const claim = randomUUID(), now = Math.floor(Date.now() / 1000);
      try {
        await dynamo.send(new UpdateItemCommand({ TableName: table, Key: key(id), UpdateExpression: "SET #status = :sending, #claim = :claim, #lease = :lease", ConditionExpression: "#status <> :sent AND (attribute_not_exists(#lease) OR #lease < :now)", ExpressionAttributeNames: { "#status": channel + "EmailStatus", "#claim": channel + "EmailClaim", "#lease": channel + "EmailLease" }, ExpressionAttributeValues: { ":sending": { S: "SENDING" }, ":sent": { S: "SENT" }, ":claim": { S: claim }, ":lease": { N: String(now + 120) }, ":now": { N: String(now) } } })); return claim;
      } catch (error) { if (error.name === "ConditionalCheckFailedException") return null; throw error; }
    },
    async sent(id, channel, claim, messageId) {
      await dynamo.send(new UpdateItemCommand({ TableName: table, Key: key(id), UpdateExpression: "SET #status = :sent, #message = :message REMOVE #claim, #lease", ConditionExpression: "#claim = :claim", ExpressionAttributeNames: { "#status": channel + "EmailStatus", "#message": channel + "EmailMessageId", "#claim": channel + "EmailClaim", "#lease": channel + "EmailLease" }, ExpressionAttributeValues: { ":sent": { S: "SENT" }, ":message": { S: messageId }, ":claim": { S: claim } } }));
    },
    async release(id, channel, claim) {
      await dynamo.send(new UpdateItemCommand({ TableName: table, Key: key(id), UpdateExpression: "SET #status = :pending REMOVE #claim, #lease", ConditionExpression: "#claim = :claim", ExpressionAttributeNames: { "#status": channel + "EmailStatus", "#claim": channel + "EmailClaim", "#lease": channel + "EmailLease" }, ExpressionAttributeValues: { ":pending": { S: "PENDING" }, ":claim": { S: claim } } }));
    }
  };
}
function mimeEmail({ quote, pdfBase64, companyCopy }, settings) {
  const from = settings.email?.sender, company = settings.email?.company;
  if (![from, company].every(address => typeof address === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address))) throw new Error("EMAIL_NOT_CONFIGURED");
  const to = companyCopy ? company : quote.contact.email, boundary = "quote-" + quote.id;
  const body = "Hola " + quote.contact.name + ",\n\nAdjuntamos tu cotización " + quote.id + " de Sorprendente Tour.\nVigencia: cinco días desde su emisión, hasta " + new Intl.DateTimeFormat("es-MX", { timeZone: "America/Mexico_City", dateStyle: "long", timeStyle: "short" }).format(new Date(quote.expiresAt)) + ".\n\nLa cotización no confirma una reserva ni un pago.\nWhatsApp: +52 444 189 0212\n";
  const fold = value => value.match(/.{1,76}/g).join("\r\n");
  const message = ["From: " + from, "To: " + to, "Reply-To: " + (companyCopy ? quote.contact.email : company), "Subject: =?UTF-8?B?" + Buffer.from("Cotización " + quote.id + " | Sorprendente Tour").toString("base64") + "?=", "MIME-Version: 1.0", 'Content-Type: multipart/mixed; boundary="' + boundary + '"', "", "--" + boundary, 'Content-Type: text/plain; charset="UTF-8"', "Content-Transfer-Encoding: base64", "", fold(Buffer.from(body).toString("base64")), "--" + boundary, 'Content-Type: application/pdf; name="' + quote.id + '.pdf"', 'Content-Disposition: attachment; filename="' + quote.id + '.pdf"', "Content-Transfer-Encoding: base64", "", fold(pdfBase64), "--" + boundary + "--", ""].join("\r\n");
  return { Source: from, Destinations: [to], RawMessage: { Data: Buffer.from(message, "utf8") } };
}
let ses;
function quoteMailer(settings) {
  const { SESClient, SendRawEmailCommand } = require("@aws-sdk/client-ses");
  ses = ses || new SESClient({ region: process.env.REGION });
  return async input => { const sent = await ses.send(new SendRawEmailCommand(mimeEmail(input, settings))); if (!sent.MessageId) throw new Error("EMAIL_NOT_ACCEPTED"); return { id: sent.MessageId }; };
}
module.exports = { authorizeAdmin, quoteStore, quoteMailer, mimeEmail, createAdminVerifier };
