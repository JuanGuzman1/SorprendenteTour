import { toursIDs, tours4X4IDs } from "../data/toursIDs";
import { bundlesIDs } from "../data/bundlesIDs";
import { grutaDeXilo, priceGrutaDeXilo } from "../data/grutaDeXilo";
import { travesiaDelCafe, priceTravesiaDelCafe } from "../data/travesiaDelCafe";

// Illustrative rates for the client review, never live prices or availability.
const tourNames = ["Tour Zacahuil", "Tour Bocoles", "Tour Enchiladas", "Tour Acamayas", "Tour Mojarras", "Tour Marranada", "Tour Arqueológico"];
const vehicleNames = { quad: "Cuatrimoto", u2p: "Unidad para 2 personas", rzr900: "RZR 900", maverickX3: "Maverick X3", defender: "Defender" };
const catalogs = {
  TOUR: Object.values(toursIDs).map((id, index) => ({ id, name: tourNames[index], pppXilitla: 1000, pppValles: 1200 })),
  BUNDLE: Object.values(bundlesIDs).map((id, index) => ({
    id, name: "Paquete de demostración " + (index + 1),
    ...Object.fromEntries([2, 3, 4, 5].flatMap(count => [["p" + count + "pXilitla", 2500 + index * 500], ["p" + count + "pValles", 2700 + index * 500]]))
  })),
  TOUR4X4: Object.entries(tours4X4IDs).map(([key, id]) => ({ id, name: key.replace(/^ruta/, "Ruta "), quad: 900, u2p: 1400, rzr900: 2500, maverickX3: 3000, defender: 3500 }))
};
const STORAGE_KEY = "sorprendente-preview-orders";
const memory = new Map();
function remember(order) {
  memory.set(order.orderId, order);
  try {
    const records = JSON.parse(sessionStorage.getItem(STORAGE_KEY) || "{}");
    records[order.orderId] = order;
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  } catch { /* A private tab may disable browser storage. */ }
}
function restore(input) {
  let order = memory.get(input.orderId);
  try { order = order || JSON.parse(sessionStorage.getItem(STORAGE_KEY) || "{}")[input.orderId]; } catch { /* Fall back to memory. */ }
  if (!order || order.checkoutToken !== input.checkoutToken) throw new Error("ORDER_NOT_FOUND");
  return order;
}
function prepare(input) {
  if (!input.acceptedTerms) throw new Error("TERMS_REQUIRED");
  if (!input.items?.length) throw new Error("INVALID_CART");
  const items = input.items.map(item => {
    if (item.productId === grutaDeXilo.id) return priceGrutaDeXilo(item);
    if (item.productId === travesiaDelCafe.id) return priceTravesiaDelCafe(item);
    const product = catalogs[item.kind]?.find(product => product.id === item.productId);
    if (!product || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 12 || !["xilitla", "ciudad-valles"].includes(item.departure)) throw new Error("INVALID_CART");
    const suffix = item.departure === "xilitla" ? "Xilitla" : "Valles";
    const field = item.kind === "TOUR4X4" ? item.vehicle : item.kind === "BUNDLE" ? "p" + Math.min(item.quantity, 5) + "p" + suffix : "ppp" + suffix;
    const unitAmountCents = Math.round((product[field] + (item.kind === "TOUR" && item.meal ? 200 : 0)) * 100);
    if (!Number.isFinite(unitAmountCents)) throw new Error("UNAVAILABLE_PRICE");
    return { ...item, name: product.name, meal: item.kind === "BUNDLE" || item.meal, vehicleLabel: vehicleNames[item.vehicle] || null, unitAmountCents, lineTotalCents: unitAmountCents * item.quantity };
  });
  const totalCents = items.reduce((sum, item) => sum + item.lineTotalCents, 0);
  const orderId = "DEMO-" + (typeof window !== "undefined" && window.crypto?.randomUUID ? window.crypto.randomUUID() : Date.now().toString(36) + "-" + Math.random().toString(36).slice(2));
  const order = {
    orderId, id: orderId, paymentId: "SIN-COBRO-" + orderId, checkoutToken: orderId,
    paypalClientId: "preview-only", totalCents, currency: "MXN", cartJson: JSON.stringify(items),
    email: input.contact.email, phone: input.contact.phone, priceChanged: totalCents !== input.expectedTotalCents,
    status: "PENDING", createdAt: new Date().toISOString(), paidAt: null, notificationStatus: "DISABLED"
  };
  remember(order);
  return order;
}
export function previewGraphql({ query, variables = {} }) {
  if (/\b(createGuestQuote|createAdminQuote|retryQuoteEmail|retryAdminQuoteEmail|getAdminQuote|listAdminQuotes)\(/.test(query)) return require("../quotes/preview").previewQuoteGraphql({ query, variables }, catalogs);
  if (/\bprepareGuestOrder\(/.test(query)) return { data: { prepareGuestOrder: prepare(variables.input) } };
  if (/\bcompleteGuestOrder\(/.test(query)) {
    const order = { ...restore(variables.input), status: "APPROVED", paidAt: new Date().toISOString() };
    remember(order);
    return { data: { completeGuestOrder: order } };
  }
  if (/\bguestOrderStatus\(/.test(query)) return { data: { guestOrderStatus: restore(variables.input) } };
  if (/\bcreateContactForm\(/.test(query)) return { data: { createContactForm: { ...variables.input, id: "DEMO-CONTACTO" } } };
  for (const [field, kind] of [["getTour4x4", "TOUR4X4"], ["getTour", "TOUR"], ["getBundle", "BUNDLE"]]) {
    if (query.includes(field + "(")) return { data: { [field]: catalogs[kind].find(product => product.id === variables.id) || null } };
  }
  throw new Error("Operación no disponible en la vista previa.");
}
