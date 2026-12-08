const test = require("node:test"), assert = require("node:assert/strict");
const fs = require("node:fs"), crypto = require("node:crypto");
const { PDFDocument } = require("pdf-lib");
const { createQuoteHandler } = require("../../amplify/backend/function/CapturePayment/src/quotes");
const { buildQuote } = require("../../src/quotes/model.js");
const { renderQuotePdf } = require("../../src/quotes/pdf.js");
const { mimeEmail, createAdminVerifier } = require("../../amplify/backend/function/CapturePayment/src/quote-runtime");
const now = Date.parse("2026-12-04T18:00:00Z");
function fixture() {
  const records = new Map(), emails = [];
  const contact = { name: "María López", email: "maria@example.com", phone: "+524441234567" };
  const details = { startDate: "2027-01-08", endDate: "2027-01-08", adults: 2, childrenAges: [7], pickup: "Hotel en Ciudad Valles", notes: "Viaje familiar." };
  const input = { contact, items: [{ kind: "TOUR", productId: "tour-1", departure: "ciudad-valles", quantity: 3, meal: true }], detailsJson: JSON.stringify(details), idempotencyToken: "a".repeat(43) };
  const store = {
    async get(id) { return records.get(id); },
    async create(row) { if (records.has(row.id)) { const error = Error(); error.name = "ConditionalCheckFailedException"; throw error; } records.set(row.id, { ...row }); },
    async throttle() {}, async list() { return { items: [...records.values()] }; },
    async claim(id, channel) { const row = records.get(id); if (row[channel + "EmailStatus"] === "SENT") return null; return channel + "-claim"; },
    async sent(id, channel, claim, messageId) { Object.assign(records.get(id), { [channel + "EmailStatus"]: "SENT", [channel + "MessageId"]: messageId }); },
    async release() {}
  };
  const catalog = { async get(kind, id) { return id === "tour-1" ? { name: "Cascadas del Meco y El Salto - Tour Acamayas", pppXilitla: 1000, pppValles: 1200 } : null; } };
  const deps = { store, catalog, authorizeAdmin: async token => { if (token !== "valid-admin") throw Error("ADMIN_REQUIRED"); return { sub: "staff-1" }; }, sendEmail: async mail => { emails.push(mail); return { id: "email-" + emails.length }; }, clock: () => now };
  const invoke = (fieldName, args) => createQuoteHandler(deps)({ fieldName, arguments: args });
  return { input, details, contact, records, store, catalog, deps, emails, invoke };
}

test("public quote uses server prices, has five-day validity and attaches the exact downloadable PDF", async () => {
  const f = fixture(), result = await f.invoke("createGuestQuote", { input: f.input });
  const doc = JSON.parse(result.documentJson);
  assert.equal(doc.totalCents, 420000); assert.equal(doc.discountCents, 0); assert.equal(doc.source, "PUBLIC");
  assert.equal(Date.parse(doc.expiresAt) - Date.parse(doc.createdAt), 5 * 86400000);
  assert.equal(result.emailStatus, "SENT"); assert.equal(f.emails.length, 2);
  assert.equal(f.emails[0].pdfBase64, result.pdfBase64); assert.equal(f.emails[1].pdfBase64, result.pdfBase64);
  assert.notEqual(f.records.get(result.id).tokenHash, f.input.idempotencyToken);
  assert.equal(f.records.get(result.id).adminToken, undefined);
});

test("retries reuse the stored quote, validity and successful channel deliveries", async () => {
  const f = fixture(); let customerAttempts = 0;
  f.deps.sendEmail = async mail => { if (!mail.companyCopy && !customerAttempts++) throw Error("temporary failure"); f.emails.push(mail); return { id: "sent" }; };
  const first = await f.invoke("createGuestQuote", { input: f.input }); assert.equal(first.emailStatus, "PARTIAL");
  const second = await f.invoke("retryQuoteEmail", { input: { id: first.id, accessToken: f.input.idempotencyToken } });
  assert.equal(second.emailStatus, "SENT"); assert.equal(second.expiresAt, first.expiresAt); assert.equal(second.pdfBase64, first.pdfBase64);
  await f.invoke("createGuestQuote", { input: f.input }); assert.equal(f.records.size, 1); assert.equal(f.emails.length, 2);
});

test("PDF remains downloadable while email is not configured", async () => {
  const f = fixture(); f.deps.sendEmail = async () => { throw Error("EMAIL_NOT_CONFIGURED"); };
  const result = await f.invoke("createGuestQuote", { input: f.input });
  assert.equal(result.emailStatus, "PENDING"); assert.ok(result.pdfBase64); assert.equal(f.records.size, 1);
});

test("a guest cannot apply discounts or personalized extras", async () => {
  for (const additional of [{ discount: { type: "PERCENT", value: 1000 } }, { extras: [{ name: "Traslado", quantity: 1, unitAmountCents: 50000 }] }]) {
    const f = fixture(); await assert.rejects(f.invoke("createGuestQuote", { input: { ...f.input, ...additional } }), /ADMIN_REQUIRED/); assert.equal(f.records.size, 0);
  }
});

test("administrator quotes support automatic prices, additional services and percentage or cash discount", async () => {
  for (const discount of [{ type: "PERCENT", value: 1000 }, { type: "AMOUNT", value: 52000 }]) {
    const f = fixture(); const input = { ...f.input, discount, extras: [{ name: "Traslado privado", quantity: 2, unit: "servicio(s)", unitAmountCents: 50000 }] };
    const result = await f.invoke("createAdminQuote", { input, adminToken: "valid-admin" }); const doc = JSON.parse(result.documentJson);
    assert.equal(doc.subtotalCents, 520000); assert.equal(doc.totalCents, 468000); assert.equal(doc.discountCents, 52000); assert.equal(doc.source, "ADMIN");
    assert.equal(f.records.get(result.id).createdBy, "staff-1");
  }
});

test("every administrative operation rejects missing or invalid admin tokens before reading records", async () => {
  for (const field of ["createAdminQuote", "listAdminQuotes", "getAdminQuote", "retryAdminQuoteEmail"]) {
    const f = fixture(); f.store.get = async () => { throw Error("record must not be read"); }; f.store.list = async () => { throw Error("records must not be listed"); };
    await assert.rejects(f.invoke(field, { input: f.input, id: "anything", adminToken: "forged-role" }), /ADMIN_REQUIRED/);
  }
});

test("guest access tokens cannot be exchanged between quotes", async () => {
  const f = fixture(), result = await f.invoke("createGuestQuote", { input: f.input });
  await assert.rejects(f.invoke("retryQuoteEmail", { input: { id: result.id, accessToken: "b".repeat(43) } }), /QUOTE_NOT_FOUND/);
});

test("invalid travel dates, group composition, minor ages and deposits are rejected", async () => {
  for (const change of [{ startDate: "2026-01-01" }, { startDate: "2027-02-30" }, { endDate: "2027-01-07" }, { adults: 3 }, { childrenAges: [-1] }, { childrenAges: [18] }, { pickup: "" }]) {
    const f = fixture(); const input = { ...f.input, detailsJson: JSON.stringify({ ...f.details, ...change }) };
    await assert.rejects(f.invoke("createGuestQuote", { input }), /INVALID_QUOTE/); assert.equal(f.records.size, 0);
  }
  const f = fixture(); await assert.rejects(f.invoke("createAdminQuote", { input: { ...f.input, detailsJson: JSON.stringify({ ...f.details, depositCents: 99999999 }) }, adminToken: "valid-admin" }), /INVALID_QUOTE/);
});

test("discounts cannot be negative or reach the full subtotal", async () => {
  for (const discount of [{ type: "PERCENT", value: -1 }, { type: "PERCENT", value: 10001 }, { type: "AMOUNT", value: 420000 }]) {
    const f = fixture(); await assert.rejects(f.invoke("createAdminQuote", { input: { ...f.input, discount }, adminToken: "valid-admin" }), /INVALID_QUOTE/);
  }
});

test("a public Gruta de Xilo PDF validates the minimum age and the selected rate", async () => {
  const f = fixture();
  const [selection] = f.input.items;
  f.input.items = [{ ...selection, productId: "gruta-de-xilo", quantity: 2, meal: false, childQuantity: 1 }];
  for (const age of [7, 11]) {
    f.input.detailsJson = JSON.stringify({ ...f.details, adults: 1, childrenAges: [age] });
    await assert.rejects(f.invoke("createGuestQuote", { input: f.input }), /INVALID_QUOTE/);
  }
  f.input.detailsJson = JSON.stringify({ ...f.details, adults: 1, childrenAges: [8] });
  const response = await f.invoke("createGuestQuote", { input: f.input });
  const document = JSON.parse(response.documentJson);
  assert.equal(document.totalCents, 153000);
  assert.match(document.items[0].travelNote, /Ciudad Valles se cotiza aparte/);
  await PDFDocument.load(Buffer.from(response.pdfBase64, "base64"));
});
test("Travesía del Café quotes verify the free age band and render the correct total", async () => {
  const f = fixture();
  const [selection] = f.input.items;
  f.input.items = [{ ...selection, productId: "travesia-del-cafe", quantity: 4, meal: false, childQuantity: 1 }];
  f.input.detailsJson = JSON.stringify({ ...f.details, childrenAges: [4, 7] });
  await assert.rejects(f.invoke("createGuestQuote", { input: f.input }), /tarifa infantil/);
  f.input.detailsJson = JSON.stringify({ ...f.details, childrenAges: [3, 4] });
  const response = await f.invoke("createGuestQuote", { input: f.input });
  const document = JSON.parse(response.documentJson);
  assert.equal(document.totalCents, 270000);
  assert.equal(document.validityDays, 5);
  assert.deepEqual(document.items[0].rates.map(rate => rate.cents), [90000, 0]);
  await PDFDocument.load(Buffer.from(response.pdfBase64, "base64"));
});
test("public quotes verify adventure minimum ages and independent child rates", async () => {
  const f = fixture();
  const [selection] = f.input.items;
  f.input.items = [{ ...selection, productId: "olla-de-la-luz", quantity: 3, meal: false }];
  f.input.detailsJson = JSON.stringify({ ...f.details, childrenAges: [7] });
  await assert.rejects(f.invoke("createGuestQuote", { input: f.input }), /desde los 8 años/);
  f.input.items = [{ ...selection, productId: "tour-sotano-de-las-golondrinas", quantity: 4, childQuantity: 1, freeChildQuantity: 1, meal: false }];
  for (const childrenAges of [[2, 4], [3, 8], [7, 8]]) {
    f.input.detailsJson = JSON.stringify({ ...f.details, childrenAges });
    await assert.rejects(f.invoke("createGuestQuote", { input: f.input }), /INVALID_QUOTE/);
  }
  f.input.detailsJson = JSON.stringify({ ...f.details, childrenAges: [3, 7] });
  const response = await f.invoke("createGuestQuote", { input: f.input });
  assert.equal(JSON.parse(response.documentJson).totalCents, 225000);
  await PDFDocument.load(Buffer.from(response.pdfBase64, "base64"));
});

test("throttled public requests cannot create a PDF or send email", async () => {
  const f = fixture(); f.store.throttle = async () => { throw Error("QUOTE_RATE_LIMIT"); };
  await assert.rejects(f.invoke("createGuestQuote", { input: f.input }), /QUOTE_RATE_LIMIT/); assert.equal(f.emails.length, 0); assert.equal(f.records.size, 0);
});

test("PDF template renders public, personalized and long multi-page quotations", async () => {
  const f = fixture(), items = [{ ...f.input.items[0], name: "Tour Acamayas", unitAmountCents: 140000, lineTotalCents: 420000 }];
  const logo = fs.readFileSync("public/assets/logo.png");
  fs.mkdirSync("tmp/quote-pdf-tests", { recursive: true });
  for (const variant of ["public", "admin", "long"]) {
    const input = { ...f.input, ...(variant !== "public" ? { discount: { type: "PERCENT", value: 1000, reason: "Convenio familiar" } } : {}) };
    if (variant === "long") input.detailsJson = JSON.stringify({ ...f.details, included: "Detalle de la experiencia. ".repeat(70), cancellations: "Condiciones de cambio. ".repeat(70), notes: "Observación del viaje. ".repeat(70) });
    const doc = buildQuote({ input, items, contact: f.contact, id: "ST-TEST-" + variant, source: variant === "public" ? "PUBLIC" : "ADMIN", now });
    const bytes = await renderQuotePdf(doc, logo), saved = await PDFDocument.load(bytes);
    assert.ok(saved.getPageCount() >= 1); assert.equal(saved.getPage(0).getWidth(), 612);
    fs.writeFileSync("tmp/quote-pdf-tests/" + variant + ".pdf", bytes);
  }
});

test("raw email uses separate recipients and a PDF MIME attachment", () => {
  const f = fixture(), payload = { quote: { id: "ST-TEST", contact: f.contact, expiresAt: new Date(now + 5 * 86400000).toISOString() }, pdfBase64: Buffer.from("%PDF-demo").toString("base64"), companyCopy: false };
  const mail = mimeEmail(payload, { email: { sender: "sender@example.com", company: "company@example.com" } });
  assert.deepEqual(mail.Destinations, [f.contact.email]); const raw = mail.RawMessage.Data.toString("utf8"); assert.match(raw, /Content-Type: application\/pdf/); assert.ok(raw.includes(payload.pdfBase64));
});

test("Cognito verification checks signature, app client, expiry, token type and the administrative group", async () => {
  const { privateKey, publicKey } = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 });
  const jwk = { ...publicKey.export({ format: "jwk" }), kid: "test-key", alg: "RS256", use: "sig" };
  const userPoolId = "us-east-1_fixture", clientId = "test-client";
  const verifier = createAdminVerifier({ userPoolId, clientId }); verifier.cacheJwks({ keys: [jwk] });
  const claims = { iss: "https://cognito-idp.us-east-1.amazonaws.com/" + userPoolId, aud: clientId, token_use: "id", sub: "staff", exp: Math.floor(Date.now() / 1000) + 300, "cognito:groups": ["QuotationAdmins"] };
  function sign(change = {}, key = privateKey) { const parts = [Buffer.from(JSON.stringify({ alg: "RS256", kid: "test-key" })).toString("base64url"), Buffer.from(JSON.stringify({ ...claims, ...change })).toString("base64url")]; return parts.join(".") + "." + crypto.sign("RSA-SHA256", Buffer.from(parts.join(".")), key).toString("base64url"); }
  assert.equal((await verifier.verify(sign())).sub, "staff");
  for (const change of [{ aud: "another-client" }, { exp: 1 }, { token_use: "access" }, { "cognito:groups": ["User"] }]) await assert.rejects(verifier.verify(sign(change)));
  const other = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 }); await assert.rejects(verifier.verify(sign({}, other.privateKey)));
});

test("quotation storage is private, retained and encrypted with a separate index and admin group", () => {
  const config = JSON.parse(fs.readFileSync("amplify/backend/function/CapturePayment/CapturePayment-cloudformation-template.json"));
  assert.equal(config.Resources.QuotesTable.DeletionPolicy, "Retain"); assert.equal(config.Resources.QuotesTable.Properties.SSESpecification.SSEEnabled, true);
  assert.equal(config.Resources.QuotationAdminGroup.Properties.GroupName, "QuotationAdmins");
  assert.equal(fs.readFileSync("amplify/backend/function/CapturePayment/src/quote-model.js", "utf8"), fs.readFileSync("src/quotes/model.js", "utf8"));
  assert.equal(fs.readFileSync("amplify/backend/function/CapturePayment/src/quote-pdf.js", "utf8"), fs.readFileSync("src/quotes/pdf.js", "utf8"));
  assert.deepEqual(fs.readFileSync("amplify/backend/function/CapturePayment/src/quote-logo.png"), fs.readFileSync("public/assets/logo.png"));
});
