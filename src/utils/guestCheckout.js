import { API } from "./apiClient";
import { prepareGuestOrder, completeGuestOrder, guestOrderStatus } from "../graphql/guestCheckout";

const SESSION_KEY = "sorprendente-guest-checkout-v1";
export const companyWhatsApp = "524441890212";
export const formatMoney = cents => new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" }).format(cents / 100);
const errors = {
  INVALID_CONTACT: "Revisa tu correo electrónico y tu celular.",
  INVALID_CART: "Vuelve a seleccionar los recorridos desde el catálogo.",
  TERMS_REQUIRED: "Acepta los términos y condiciones para continuar.",
  UNAVAILABLE_PRICE: "Una tarifa cambió o no está disponible. Revisa el recorrido antes de continuar.",
  UNAVAILABLE_PRODUCT: "Un recorrido ya no está disponible. Revisa tu carrito.",
  QUOTE_EXPIRED: "Esta cotización venció. Actualiza el pedido antes de pagar.",
  PAYMENT_NOT_APPROVED: "Completa la aprobación del pago en PayPal para continuar.",
  PAYMENT_PENDING: "PayPal todavía está procesando el pago. Comprueba su estado en unos momentos.",
  PAYMENT_MISMATCH: "Tu pago necesita revisión. Contacta al equipo con tu número de pedido y evita realizar otro pago.",
  CONFIRMATION_PENDING: "Todavía no pudimos recuperar la confirmación. No vuelvas a pagar; usa Comprobar pago.",
  ORDER_NOT_FOUND: "No pudimos recuperar este pedido. Contacta al equipo con tu referencia.",
};
async function request(query, input, field) {
  try {
    const response = await API.graphql({ query, variables: { input }, authMode: "API_KEY" });
    if (response.errors?.length || !response.data?.[field]) throw response;
    return response.data[field];
  } catch (original) {
    const detail = original?.errors?.map(error => error.message).join(" ") || original?.message || "";
    const code = Object.keys(errors).find(key => detail.includes(key));
    const error = new Error(errors[code] || "El pago no está disponible por el momento. Intenta de nuevo o consulta al equipo por WhatsApp.");
    error.code = code || "CHECKOUT_UNAVAILABLE";
    throw error;
  }
}
export function cartInput(cart) {
  return cart.map(item => ({
    kind: item.kind, productId: item.productId, departure: item.departure,
    quantity: item.quantity, meal: Boolean(item.meal), vehicle: item.vehicle || null,
    ...(item.childQuantity != null ? { childQuantity: item.childQuantity } : {}),
  }));
}
export const prepareCheckout = input => {
  const raw = String(input.contact.phone || "").trim();
  let digits = raw.replace(/[\s()+.-]/g, "");
  if (/^\d{10}$/.test(digits)) digits = "52" + digits;
  if (!/^\d{8,15}$/.test(digits) || digits.startsWith("0") || (!raw.startsWith("+") && !(digits.length === 12 && digits.startsWith("52")))) return Promise.reject(new Error("Revisa el celular: usa 10 dígitos en México o incluye el código de país."));
  return request(prepareGuestOrder, { ...input, contact: { ...input.contact, email: input.contact.email.trim().toLowerCase(), phone: "+" + digits } }, "prepareGuestOrder");
};
export const completeCheckout = session => request(completeGuestOrder, { orderId: session.orderId, checkoutToken: session.checkoutToken }, "completeGuestOrder");
export const readCheckoutStatus = session => request(guestOrderStatus, { orderId: session.orderId, checkoutToken: session.checkoutToken }, "guestOrderStatus");
export function loadCheckoutSession() {
  try { return JSON.parse(window.sessionStorage.getItem(SESSION_KEY) || "null"); } catch { return null; }
}
export function saveCheckoutSession(session) {
  try { if (session) window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(session)); else window.sessionStorage.removeItem(SESSION_KEY); } catch { /* Checkout still works when storage is unavailable. */ }
}
export function receiptItems(receipt) {
  try { const result = JSON.parse(receipt.cartJson); return Array.isArray(result) ? result : []; } catch { return []; }
}
export function childRateDescription(item) {
  if (!(item.childQuantity > 0)) return "";
  const childRate = item.rates?.[1];
  const suffix = childRate?.cents === 0 ? " sin costo" : " con tarifa infantil";
  return `${item.childQuantity} de ${childRate?.unit || "8 a 10 años"}${suffix}`;
}
export function orderWhatsAppUrl(receipt) {
  const lines = receiptItems(receipt).map(item => {
    const options = item.kind === "TOUR4X4" ? item.vehicleLabel : (item.meal ? "Alimentos incluidos" : "Sin alimentos adicionales");
    const travel = item.travelNote || "salida de " + (item.departure === "xilitla" ? "Xilitla" : "Ciudad Valles");
    const childRate = childRateDescription(item);
    const rates = childRate ? " · " + childRate : "";
    return item.name + " · " + item.quantity + (item.kind === "TOUR4X4" ? " vehículo(s)" : " persona(s)") + rates + " · " + travel + (options ? " · " + options : "") + " · " + formatMoney(item.lineTotalCents) + " MXN";
  });
  const text = ["Hola, realicé el pedido " + receipt.id + " en Sorprendente Tour.", "Correo: " + receipt.email, "Celular: " + receipt.phone, ...lines, "Total pagado: " + formatMoney(receipt.totalCents) + " MXN.", "Referencia PayPal: " + receipt.paymentId, "Quisiera confirmar fecha, horario y punto de encuentro."].join("\n");
  return "https://wa.me/" + companyWhatsApp + "?text=" + encodeURIComponent(text);
}
