const { createHash, randomBytes, randomUUID, timingSafeEqual } = require("node:crypto");
const { grutaDeXilo, priceGrutaDeXilo } = require("./gruta-de-xilo");
const { travesiaDelCafe, priceTravesiaDelCafe } = require("./travesia-del-cafe");
const { adventureTours, priceAdventureTour } = require("./adventure-tours");
const { offroadRoutes, offroadVehicles, surrealistaRouteId } = require("./offroad-rates");

const CITIES = new Set(["xilitla", "ciudad-valles"]);
const VEHICLES = new Map([
  ...offroadVehicles.map(({ id, name }) => [id, name]),
  ["quad", "Cuatrimoto"],
  ["rzr900", "RZR 900"],
]);
const OFFROAD_ROUTES = new Map(Object.values(offroadRoutes).map(tour => [tour.id, tour]));

function checkoutError(code, message) {
  const error = new Error(code + ": " + message);
  error.code = code;
  return error;
}
function normalizeContact(contact = {}) {
  const email = String(contact.email || "").trim().toLowerCase();
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw checkoutError("INVALID_CONTACT", "Ingresa un correo electrónico válido.");
  }
  const raw = String(contact.phone || "").trim();
  let digits = raw.replace(/[\s()+.-]/g, "");
  if (/^\d{10}$/.test(digits)) digits = "52" + digits;
  if (!/^\d{8,15}$/.test(digits) || digits.startsWith("0") || (!raw.startsWith("+") && !(digits.length === 12 && digits.startsWith("52")))) {
    throw checkoutError("INVALID_CONTACT", "Ingresa un celular de 10 dígitos o con código de país.");
  }
  const name = String(contact.name || "").trim();
  if (name.length > 100 || /[\r\n\x00-\x1f]/.test(name)) throw checkoutError("INVALID_CONTACT", "Revisa el nombre.");
  return { email, phone: "+" + digits, name };
}
function toCents(value) {
  const numeric = Number(value);
  const cents = Math.round(numeric * 100);
  if (!Number.isFinite(numeric) || !Number.isSafeInteger(cents) || cents <= 0 || cents > 100000000) {
    throw checkoutError("UNAVAILABLE_PRICE", "Una tarifa no está disponible. Consulta al equipo.");
  }
  return cents;
}
async function priceItems(items, catalog) {
  if (!Array.isArray(items) || !items.length || items.length > 20) throw checkoutError("INVALID_CART", "Revisa los recorridos de tu carrito.");
  return Promise.all(items.map(async item => {
    if (item.productId === grutaDeXilo.id) return priceGrutaDeXilo(item);
    if (item.productId === travesiaDelCafe.id) return priceTravesiaDelCafe(item);
    if (adventureTours.some(tour => tour.id === item.productId)) return priceAdventureTour(item);
    if (!["TOUR", "BUNDLE", "TOUR4X4"].includes(item.kind) || typeof item.productId !== "string" || !/^[a-zA-Z0-9-]{1,100}$/.test(item.productId)) {
      throw checkoutError("INVALID_CART", "Selecciona nuevamente el recorrido desde el catálogo.");
    }
    if (!Number.isInteger(item.quantity) || item.quantity < (item.kind === "TOUR4X4" ? 1 : 2) || item.quantity > 12 || !CITIES.has(item.departure)) {
      throw checkoutError("INVALID_CART", "Revisa la cantidad y la ciudad de salida.");
    }
    if (typeof item.meal !== "boolean") throw checkoutError("INVALID_CART", "Revisa la opción de alimentos.");
    if (item.kind === "TOUR4X4" && (item.departure !== "xilitla" || !VEHICLES.has(item.vehicle) || item.meal)) {
      throw checkoutError("INVALID_CART", "Selecciona un vehículo disponible en Xilitla.");
    }
    const wasSurrealista = item.kind === "TOUR4X4" && item.productId === surrealistaRouteId;
    const productId = wasSurrealista ? offroadRoutes.nanacatli.id : item.productId;
    const publishedRoute = item.kind === "TOUR4X4" ? OFFROAD_ROUTES.get(productId) : undefined;
    const publishedRate = publishedRoute?.rates[item.vehicle];
    if (wasSurrealista && publishedRate === undefined) {
      throw checkoutError("UNAVAILABLE_PRICE", "Selecciona un vehículo disponible para la Ruta Nanacatli.");
    }
    const product = publishedRate === undefined ? await catalog.get(item.kind, productId) : publishedRoute;
    if (!product?.name) throw checkoutError("UNAVAILABLE_PRODUCT", "Un recorrido ya no está disponible.");
    let field;
    if (item.kind === "TOUR") field = item.departure === "xilitla" ? "pppXilitla" : "pppValles";
    if (item.kind === "BUNDLE") field = "p" + Math.min(item.quantity, 5) + "p" + (item.departure === "xilitla" ? "Xilitla" : "Valles");
    if (item.kind === "TOUR4X4") field = item.vehicle;
    const unitAmountCents = toCents(publishedRate ?? product[field]) + (item.kind === "TOUR" && item.meal ? 20000 : 0);
    return {
      kind: item.kind, productId, name: product.name,
      departure: item.departure, quantity: item.quantity,
      meal: item.kind === "BUNDLE" || item.meal,
      vehicle: item.kind === "TOUR4X4" ? item.vehicle : null,
      vehicleLabel: item.kind === "TOUR4X4" ? VEHICLES.get(item.vehicle) : null,
      unitAmountCents, lineTotalCents: unitAmountCents * item.quantity,
    };
  }));
}
function tokenHash(token) { return createHash("sha256").update(token).digest("hex"); }
function authorize(order, token) {
  if (!order || typeof token !== "string" || !/^[a-zA-Z0-9_-]{43}$/.test(token)) throw checkoutError("ORDER_NOT_FOUND", "No encontramos el pedido. Revisa tu confirmación.");
  const expected = Buffer.from(order.tokenHash || "", "hex");
  const received = Buffer.from(tokenHash(token), "hex");
  if (expected.length !== received.length || !timingSafeEqual(expected, received)) throw checkoutError("ORDER_NOT_FOUND", "No encontramos el pedido. Revisa tu confirmación.");
}
function receipt(order) {
  const statuses = [order.customerEmailStatus, order.companyEmailStatus, order.companyWhatsAppStatus];
  return {
    id: order.id, status: order.status, totalCents: order.totalCents, currency: "MXN",
    email: order.email, phone: order.phone, cartJson: order.cartJson, paymentId: order.paymentId || "",
    createdAt: order.createdAt, paidAt: order.paidAt || null,
    notificationStatus: statuses.every(status => status === "SENT") ? "SENT" : (order.customerEmailStatus === "SENT" && order.companyEmailStatus === "SENT" && order.companyWhatsAppStatus === "DISABLED" ? "EMAIL_SENT" : "PENDING"),
  };
}
function verifyPayment(payment, order) {
  if (payment.id !== order.paymentId || payment.purchase_units?.length !== 1) throw checkoutError("PAYMENT_MISMATCH", "No pudimos conciliar el pago. Contacta al equipo con tu número de pedido.");
  const unit = payment.purchase_units[0];
  const captures = unit.payments?.captures || [];
  if (unit.custom_id !== order.id || unit.reference_id !== order.id || captures.length !== 1) throw checkoutError("PAYMENT_MISMATCH", "No pudimos conciliar el pago. Contacta al equipo.");
  const capture = captures[0];
  if (capture.status === "PENDING") throw checkoutError("PAYMENT_PENDING", "PayPal todavía está procesando el pago. Comprueba el estado en unos momentos.");
  if (payment.status !== "COMPLETED" || capture.status !== "COMPLETED" || capture.amount?.currency_code !== "MXN" || toCents(capture.amount.value) !== order.totalCents) {
    throw checkoutError("PAYMENT_MISMATCH", "El pago requiere revisión del equipo. Conserva tu número de pedido.");
  }
  return capture.id;
}

function createCheckoutHandler({ store, catalog, paypal, clock = () => Date.now(), uuid = randomUUID, newToken = () => randomBytes(32).toString("base64url") }) {
  return async event => {
    const field = event.fieldName || event.info?.fieldName;
    const input = event.arguments?.input || {};
    if (field === "prepareGuestOrder") {
      if (input.acceptedTerms !== true) throw checkoutError("TERMS_REQUIRED", "Acepta los términos para continuar.");
      const contact = normalizeContact(input.contact);
      const cart = await priceItems(input.items, catalog);
      const totalCents = cart.reduce((sum, item) => sum + item.lineTotalCents, 0);
      if (!Number.isSafeInteger(totalCents) || totalCents < 1 || totalCents > 100000000) throw checkoutError("INVALID_TOTAL", "Consulta al equipo para completar esta compra.");
      const id = uuid(), token = newToken(), now = clock();
      const order = {
        id, ...contact, tokenHash: tokenHash(token), totalCents, currency: "MXN", cartJson: JSON.stringify(cart),
        status: "PENDING", createdAt: new Date(now).toISOString(), quoteExpiresAt: Math.floor(now / 1000) + 1800,
        ttl: Math.floor(now / 1000) + 7 * 86400, termsAcceptedAt: new Date(now).toISOString(), termsVersion: "2026-12",
        customerEmailStatus: "PENDING", companyEmailStatus: "PENDING", companyWhatsAppStatus: "PENDING",
      };
      await store.create(order);
      let payment;
      try {
        payment = await paypal.createOrder(order);
        if (!payment.id) throw checkoutError("PAYMENT_UNAVAILABLE", "El pago no está disponible por el momento.");
        await store.setPayment(id, payment.id);
      } catch (error) {
        await store.markFailed(id).catch(() => {});
        throw checkoutError("PAYMENT_UNAVAILABLE", "No se inició ningún cobro. Intenta de nuevo en unos momentos.");
      }
      return {
        orderId: id, paymentId: payment.id, checkoutToken: token, paypalClientId: paypal.clientId,
        totalCents, currency: "MXN", cartJson: order.cartJson, email: contact.email, phone: contact.phone,
        priceChanged: totalCents !== input.expectedTotalCents,
      };
    }

    if (!["completeGuestOrder", "guestOrderStatus"].includes(field)) throw checkoutError("UNSUPPORTED_OPERATION", "Operación no disponible.");
    const order = await store.get(input.orderId);
    authorize(order, input.checkoutToken);
    if (field === "guestOrderStatus" || order.status === "APPROVED") return receipt(order);
    if (order.status !== "PENDING" || !order.paymentId) throw checkoutError("INVALID_ORDER", "El pedido no está listo para recibir el pago.");

    let payment = await paypal.getOrder(order.paymentId);
    if (payment.status !== "COMPLETED") {
      if (Math.floor(clock() / 1000) > order.quoteExpiresAt) throw checkoutError("QUOTE_EXPIRED", "La cotización venció. Vuelve al carrito para actualizarla.");
      if (payment.status !== "APPROVED") throw checkoutError("PAYMENT_NOT_APPROVED", "Aprueba el pago en PayPal para continuar.");
      try { payment = await paypal.capture(order.paymentId, order.id); }
      catch (error) {
        payment = await paypal.getOrder(order.paymentId);
        if (payment.status !== "COMPLETED") throw checkoutError("CONFIRMATION_PENDING", "No vuelvas a pagar. Usa Comprobar pago para consultar el estado.");
      }
    }
    // Capture responses can omit purchase metadata, even when the capture succeeded.
    // Read the full order before checking references; never relax the payment checks.
    const unit = payment.purchase_units?.[0];
    if (payment.status === "COMPLETED" && (!unit?.custom_id || !unit?.reference_id || !unit.payments?.captures)) {
      payment = await paypal.getOrder(order.paymentId);
    }
    const captureId = verifyPayment(payment, order);
    try {
      const saved = await store.markPaid(order.id, { captureId, paidAt: new Date(clock()).toISOString() });
      return receipt(saved);
    } catch (error) {
      throw checkoutError("CONFIRMATION_PENDING", "Conserva tu número de pedido y no vuelvas a pagar. Usa Comprobar pago para recuperar la confirmación.");
    }
  };
}
module.exports = { createCheckoutHandler, normalizeContact, priceItems, tokenHash, verifyPayment, checkoutError };
