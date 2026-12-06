import quoteModel from "./model.js";
import { vehicles } from "./services";
import { grutaDeXilo, priceGrutaDeXilo } from "../data/grutaDeXilo";
import { travesiaDelCafe, priceTravesiaDelCafe } from "../data/travesiaDelCafe";
const { buildQuote } = quoteModel;
const KEY = "sorprendente-preview-quotes-v1";
let memory = {};
function records() { try { return JSON.parse(sessionStorage.getItem(KEY) || "{}"); } catch { return memory; } }
function save(value) { memory = value; try { sessionStorage.setItem(KEY, JSON.stringify(value)); } catch { /* Browser memory is enough for a demo. */ } }
function output(record) { const { accessToken, ...value } = record; return value; }
export async function previewQuoteGraphql({ query, variables = {} }, catalogs) {
  const field = ["createGuestQuote", "createAdminQuote", "retryQuoteEmail", "retryAdminQuoteEmail", "getAdminQuote", "listAdminQuotes"].find(field => query.includes(field + "("));
  if (!field) throw new Error("UNSUPPORTED_OPERATION");
  if (field.includes("Admin") && variables.adminToken !== "DEMO-ONLY") throw new Error("ADMIN_REQUIRED");
  const saved = records();
  if (field === "listAdminQuotes") return { data: { [field]: { items: Object.values(saved).reverse().map(output), nextToken: null } } };
  if (["getAdminQuote", "retryAdminQuoteEmail", "retryQuoteEmail"].includes(field)) {
    const row = saved[variables.id || variables.input?.id];
    if (!row || (field === "retryQuoteEmail" && row.accessToken !== variables.input.accessToken)) throw new Error("QUOTE_NOT_FOUND");
    return { data: { [field]: output(row) } };
  }
  const input = variables.input, id = "ST-DEMO-" + input.idempotencyToken.slice(0, 16);
  if (saved[id]) return { data: { [field]: output(saved[id]) } };
  const items = input.items.map(item => {
    if (item.productId === grutaDeXilo.id) return priceGrutaDeXilo(item);
    if (item.productId === travesiaDelCafe.id) return priceTravesiaDelCafe(item);
    const product = catalogs[item.kind]?.find(product => product.id === item.productId);
    if (!product) throw new Error("INVALID_QUOTE: Selecciona un recorrido disponible.");
    const suffix = item.departure === "xilitla" ? "Xilitla" : "Valles";
    const tariff = item.kind === "TOUR4X4" ? item.vehicle : item.kind === "BUNDLE" ? "p" + Math.min(item.quantity, 5) + "p" + suffix : "ppp" + suffix;
    const unitAmountCents = Math.round((product[tariff] + (item.kind === "TOUR" && item.meal ? 200 : 0)) * 100);
    return { ...item, name: product.name, unitAmountCents, lineTotalCents: unitAmountCents * item.quantity, vehicleLabel: vehicles[item.vehicle] || null };
  });
  const document = { ...buildQuote({ input, items, contact: input.contact, id, source: field === "createAdminQuote" ? "ADMIN" : "PUBLIC" }), demo: true };
  const result = { id, documentJson: JSON.stringify(document), createdAt: document.createdAt, expiresAt: document.expiresAt, emailStatus: "DISABLED", pdfBase64: null, accessToken: input.idempotencyToken };
  saved[id] = result; save(saved);
  return { data: { [field]: output(result) } };
}
