const { createHash, timingSafeEqual } = require("node:crypto");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { normalizeContact, priceItems } = require("./checkout");
const { buildQuote } = require("./quote-model");
const { renderQuotePdf } = require("./quote-pdf");
const quoteLogo = readFileSync(join(__dirname, "quote-logo.png"));
const hash = value => createHash("sha256").update(value).digest("hex");
const operations = new Set(["createGuestQuote", "createAdminQuote", "retryQuoteEmail", "retryAdminQuoteEmail", "listAdminQuotes", "getAdminQuote"]);
function result(row, includePdf = true) {
  const sent = [row.customerEmailStatus, row.companyEmailStatus];
  return { id: row.id, documentJson: row.documentJson, createdAt: row.createdAt, expiresAt: row.expiresAt, emailStatus: sent.every(status => status === "SENT") ? "SENT" : sent.includes("SENT") ? "PARTIAL" : "PENDING", ...(includePdf ? { pdfBase64: row.pdfBase64 } : {}) };
}
function assertAccess(row, token) {
  if (!row || typeof token !== "string" || !/^[a-zA-Z0-9_-]{43}$/.test(token)) throw new Error("QUOTE_NOT_FOUND");
  const expected = Buffer.from(row.tokenHash || "", "hex"), actual = Buffer.from(hash(token), "hex");
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) throw new Error("QUOTE_NOT_FOUND");
}
function createQuoteHandler({ store, catalog, authorizeAdmin, sendEmail, clock = () => Date.now(), renderPdf = quote => renderQuotePdf(quote, quoteLogo), log = () => {} }) {
  async function notify(row) {
    const quote = JSON.parse(row.documentJson);
    await Promise.allSettled(["customer", "company"].map(async channel => {
      if (row[channel + "EmailStatus"] === "SENT") return;
      const claim = await store.claim(row.id, channel);
      if (!claim) return;
      try {
        const response = await sendEmail({ quote, pdfBase64: row.pdfBase64, companyCopy: channel === "company" });
        await store.sent(row.id, channel, claim, response.id);
      } catch {
        await store.release(row.id, channel, claim).catch(() => {});
        log({ quoteId: row.id, channel, code: "QUOTE_EMAIL_PENDING" });
      }
    }));
    return result(await store.get(row.id));
  }
  return async event => {
    const field = event.fieldName || event.info?.fieldName, args = event.arguments || {};
    if (!operations.has(field)) throw new Error("UNSUPPORTED_OPERATION");
    let admin;
    if (field.includes("Admin")) admin = await authorizeAdmin(args.adminToken);
    if (field === "listAdminQuotes") {
      const page = await store.list(args.nextToken);
      return { items: page.items.map(row => result(row, false)), nextToken: page.nextToken || null };
    }
    if (field === "getAdminQuote" || field === "retryAdminQuoteEmail") {
      const row = await store.get(args.id);
      if (!row) throw new Error("QUOTE_NOT_FOUND");
      return field === "getAdminQuote" ? result(row) : notify(row);
    }
    if (field === "retryQuoteEmail") {
      const row = await store.get(args.input?.id);
      assertAccess(row, args.input?.accessToken);
      return notify(row);
    }
    const input = args.input || {};
    if (typeof input.idempotencyToken !== "string" || !/^[a-zA-Z0-9_-]{43}$/.test(input.idempotencyToken)) throw new Error("INVALID_QUOTE: Actualiza la página y vuelve a intentar.");
    if (typeof input.detailsJson !== "string" || input.detailsJson.length > 16000) throw new Error("INVALID_QUOTE: Revisa los datos del viaje.");
    const id = "ST-" + hash(input.idempotencyToken).slice(0, 20).toUpperCase();
    const existing = await store.get(id);
    if (existing) { assertAccess(existing, input.idempotencyToken); return notify(existing); }
    const contact = normalizeContact(input.contact);
    if (!admin && (input.discount || input.extras?.length)) throw new Error("ADMIN_REQUIRED");
    const items = await priceItems(input.items, catalog);
    const quote = buildQuote({ input, items, contact, id, source: admin ? "ADMIN" : "PUBLIC", now: clock() });
    if (!admin) await store.throttle(hash(contact.email), clock());
    const bytes = await renderPdf(quote);
    if (bytes.length > 180000) throw new Error("INVALID_QUOTE: Reduce las observaciones y servicios para generar el PDF.");
    const row = {
      id, recordType: "QUOTE", tokenHash: hash(input.idempotencyToken), documentJson: JSON.stringify(quote),
      pdfBase64: Buffer.from(bytes).toString("base64"), createdAt: quote.createdAt, expiresAt: quote.expiresAt,
      createdBy: admin?.sub || "GUEST", customerEmailStatus: "PENDING", companyEmailStatus: "PENDING"
    };
    try { await store.create(row); }
    catch (error) {
      if (error.name !== "ConditionalCheckFailedException") throw error;
      const saved = await store.get(id); assertAccess(saved, input.idempotencyToken); return notify(saved);
    }
    return notify(row);
  };
}
module.exports = { createQuoteHandler, quoteOperations: operations };
