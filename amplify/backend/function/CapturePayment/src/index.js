const { DynamoDBClient, GetItemCommand, PutItemCommand, UpdateItemCommand } = require("@aws-sdk/client-dynamodb");
const { SecretsManagerClient, GetSecretValueCommand } = require("@aws-sdk/client-secrets-manager");
const { createCheckoutHandler, checkoutError } = require("./checkout");
const dynamo = new DynamoDBClient({ region: process.env.REGION });
const secrets = new SecretsManagerClient({ region: process.env.REGION });
let cachedSettings, settingsTime = 0;

function encode(item) {
  return Object.fromEntries(Object.entries(item).filter(([, value]) => value !== undefined && value !== null).map(([key, value]) => [key, typeof value === "number" ? { N: String(value) } : { S: String(value) }]));
}
function decode(item) {
  return item && Object.fromEntries(Object.entries(item).map(([key, value]) => [key, value.N !== undefined ? Number(value.N) : value.S]));
}
async function getSettings() {
  if (cachedSettings && Date.now() - settingsTime < 120000) return cachedSettings;
  const result = await secrets.send(new GetSecretValueCommand({ SecretId: process.env.CHECKOUT_SETTINGS_SECRET_ARN }));
  cachedSettings = JSON.parse(result.SecretString || "{}");
  settingsTime = Date.now();
  return cachedSettings;
}
function makeStore(table) {
  return {
    async create(order) { await dynamo.send(new PutItemCommand({ TableName: table, Item: encode(order), ConditionExpression: "attribute_not_exists(id)" })); },
    async get(id) {
      if (typeof id !== "string" || !/^[a-zA-Z0-9-]{1,100}$/.test(id)) return null;
      const result = await dynamo.send(new GetItemCommand({ TableName: table, Key: { id: { S: id } }, ConsistentRead: true }));
      return decode(result.Item);
    },
    async setPayment(id, paymentId) { await dynamo.send(new UpdateItemCommand({ TableName: table, Key: { id: { S: id } }, UpdateExpression: "SET paymentId = :paymentId", ConditionExpression: "#status = :pending", ExpressionAttributeNames: { "#status": "status" }, ExpressionAttributeValues: { ":paymentId": { S: paymentId }, ":pending": { S: "PENDING" } } })); },
    async markFailed(id) { await dynamo.send(new UpdateItemCommand({ TableName: table, Key: { id: { S: id } }, UpdateExpression: "SET #status = :failed", ExpressionAttributeNames: { "#status": "status" }, ExpressionAttributeValues: { ":failed": { S: "CREATE_FAILED" } } })); },
    async markPaid(id, details) {
      try {
        const result = await dynamo.send(new UpdateItemCommand({
          TableName: table, Key: { id: { S: id } },
          UpdateExpression: "SET #status = :paid, captureId = :capture, paidAt = :paidAt REMOVE #ttl",
          ConditionExpression: "#status = :pending",
          ExpressionAttributeNames: { "#status": "status", "#ttl": "ttl" },
          ExpressionAttributeValues: { ":paid": { S: "APPROVED" }, ":pending": { S: "PENDING" }, ":capture": { S: details.captureId }, ":paidAt": { S: details.paidAt } },
          ReturnValues: "ALL_NEW",
        }));
        return decode(result.Attributes);
      } catch (error) {
        if (error.name === "ConditionalCheckFailedException") {
          const current = await this.get(id);
          if (current?.status === "APPROVED") return current;
        }
        throw error;
      }
    },
  };
}
function makePayPal(settings) {
  const config = settings.paypal || {};
  function validateConfig() {
    if (!["https://api-m.sandbox.paypal.com", "https://api-m.paypal.com"].includes(config.baseUrl) || !config.clientId || !config.secret) throw checkoutError("CHECKOUT_NOT_CONFIGURED", "El pago está temporalmente fuera de servicio. Contacta al equipo.");
  }
  let token, tokenUntil = 0;
  async function accessToken() {
    validateConfig();
    if (token && Date.now() < tokenUntil) return token;
    const response = await fetch(config.baseUrl + "/v1/oauth2/token", {
      method: "POST", signal: AbortSignal.timeout(10000),
      headers: { Authorization: "Basic " + Buffer.from(config.clientId + ":" + config.secret).toString("base64"), "Content-Type": "application/x-www-form-urlencoded" },
      body: "grant_type=client_credentials",
    });
    if (!response.ok) throw checkoutError("PAYPAL_UNAVAILABLE", "No se pudo conectar con PayPal.");
    const result = await response.json();
    if (!result.access_token) throw checkoutError("PAYPAL_UNAVAILABLE", "No se pudo conectar con PayPal.");
    token = result.access_token; tokenUntil = Date.now() + Math.max(0, (result.expires_in - 60) * 1000);
    return token;
  }
  async function request(endpoint, options = {}) {
    const response = await fetch(config.baseUrl + endpoint, { ...options, signal: AbortSignal.timeout(10000), headers: { "Content-Type": "application/json", Authorization: "Bearer " + await accessToken(), ...options.headers } });
    if (!response.ok) throw checkoutError("PAYPAL_UNAVAILABLE", "PayPal no pudo confirmar la operación. Comprueba el estado del pedido.");
    return response.json();
  }
  return {
    clientId: config.clientId,
    createOrder(order) {
      return request("/v2/checkout/orders", {
        method: "POST", headers: { "PayPal-Request-Id": "create-" + order.id },
        body: JSON.stringify({ intent: "CAPTURE", purchase_units: [{ reference_id: order.id, custom_id: order.id, description: "Pedido Sorprendente Tour", amount: { currency_code: "MXN", value: (order.totalCents / 100).toFixed(2) } }] }),
      });
    },
    getOrder(id) { return request("/v2/checkout/orders/" + encodeURIComponent(id)); },
    capture(id, reference) { return request("/v2/checkout/orders/" + encodeURIComponent(id) + "/capture", { method: "POST", headers: { "PayPal-Request-Id": "capture-" + reference, Prefer: "return=representation" }, body: "{}" }); },
  };
}
exports.handler = async event => {
  const settings = await getSettings();
  const field = event.fieldName || event.info?.fieldName;
  if (field === "prepareGuestOrder" && (!settings.email?.sender || !settings.email?.company)) throw checkoutError("CHECKOUT_NOT_CONFIGURED", "El pago está temporalmente fuera de servicio. Contacta al equipo.");
  const tables = { TOUR: process.env.CATALOG_TOUR_TABLE, BUNDLE: process.env.CATALOG_BUNDLE_TABLE, TOUR4X4: process.env.CATALOG_TOUR4X4_TABLE };
  const catalog = { async get(kind, id) { const result = await dynamo.send(new GetItemCommand({ TableName: tables[kind], Key: { id: { S: id } }, ConsistentRead: true })); return decode(result.Item); } };
  if (["createGuestQuote", "createAdminQuote", "retryQuoteEmail", "retryAdminQuoteEmail", "listAdminQuotes", "getAdminQuote"].includes(field)) {
    const { createQuoteHandler } = require("./quotes");
    const { authorizeAdmin, quoteStore, quoteMailer } = require("./quote-runtime");
    return createQuoteHandler({ store: quoteStore(dynamo, process.env.QUOTES_TABLE, encode, decode), catalog, authorizeAdmin, sendEmail: quoteMailer(settings), log: details => console.error("Quotation email requires retry", details) })(event);
  }
  return createCheckoutHandler({ store: makeStore(process.env.CHECKOUT_TABLE), catalog, paypal: makePayPal(settings) })(event);
};
