const DAY = 86400000;
function fail(message) { throw new Error("INVALID_QUOTE: " + message); }
function text(value, max = 300) {
  if (value == null) return "";
  if (typeof value !== "string" || value.length > max || Array.from(value).some(char => char.charCodeAt(0) < 32 && ![9, 10, 13].includes(char.charCodeAt(0)))) fail("Revisa los campos de texto.");
  return value.trim();
}
function date(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value) || !Number.isFinite(Date.parse(value)) || new Date(value).toISOString().slice(0, 10) !== value) fail("Revisa las fechas del viaje.");
  return value;
}
function localDate(now) {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Mexico_City", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(now);
  const get = type => parts.find(part => part.type === type).value;
  return get("year") + "-" + get("month") + "-" + get("day");
}
function buildQuote({ input, items, contact, id, source = "PUBLIC", now = Date.now() }) {
  const admin = source === "ADMIN";
  if (!admin && (input.discount || input.extras?.length)) fail("Los descuentos y extras solo se pueden gestionar en administración.");
  let raw;
  try { raw = JSON.parse(input.detailsJson); } catch { fail("Revisa los datos del viaje."); }
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) fail("Revisa los datos del viaje.");
  const startDate = date(raw.startDate), endDate = date(raw.endDate || raw.startDate);
  if (startDate < localDate(now) || endDate < startDate || Date.parse(endDate) - Date.parse(startDate) > 365 * DAY) fail("Elige fechas vigentes y un regreso posterior a la salida.");
  const childrenAges = raw.childrenAges || [];
  if (!Array.isArray(childrenAges) || childrenAges.length > 30 || childrenAges.some(age => !Number.isInteger(age) || age < 0 || age > 17)) fail("Las edades de menores deben estar entre 0 y 17 años.");
  if (!Number.isInteger(raw.adults) || raw.adults < 1 || raw.adults > 100) fail("Indica al menos un adulto.");
  if (!admin && items.some(item => item.kind !== "TOUR4X4" && item.quantity !== raw.adults + childrenAges.length)) fail("El grupo debe coincidir con las personas cotizadas.");
  if (!admin) {
    for (const item of items) {
      if (item.minAge && childrenAges.some(age => age < item.minAge)) fail(`El recorrido admite viajeros desde los ${item.minAge} años.`);
      if (Number.isInteger(item.childMaxAge)) {
        const childCount = childrenAges.filter(age => age >= (item.childMinAge ?? 0) && age <= item.childMaxAge).length;
        if (childCount !== item.childQuantity) fail("Las edades indicadas deben coincidir con la cantidad seleccionada para la tarifa infantil.");
      }
      if (Number.isInteger(item.freeChildMaxAge) && childrenAges.filter(age => age <= item.freeChildMaxAge).length !== item.freeChildQuantity) {
        fail("Las edades indicadas deben coincidir con la cantidad de menores que viajan sin costo.");
      }
    }
  }
  if (!contact.name) fail("Indica el nombre completo del cliente.");
  const pickup = text(raw.pickup);
  if (!pickup) fail("Indica el hotel o punto de salida.");
  const serviceDates = raw.serviceDates || [];
  if (!Array.isArray(serviceDates)) fail("Revisa las fechas de los servicios.");
  const lines = items.map((item, index) => {
    const serviceDate = date(serviceDates[index] || startDate);
    if (serviceDate < startDate || serviceDate > endDate) fail("Las fechas de los tours deben quedar dentro del viaje.");
    return { ...item, date: serviceDate, unit: item.kind === "TOUR4X4" ? "vehículo(s)" : "persona(s)" };
  });
  if ((input.extras || []).length > 10) fail("Agrega como máximo diez servicios adicionales.");
  for (const extra of input.extras || []) {
    const name = text(extra.name, 150), unit = text(extra.unit, 30) || "servicio(s)";
    if (!name || !Number.isInteger(extra.quantity) || extra.quantity < 1 || extra.quantity > 999 || !Number.isInteger(extra.unitAmountCents) || extra.unitAmountCents < 1 || extra.unitAmountCents > 100000000) fail("Revisa los servicios personalizados.");
    lines.push({ name, unit, kind: "EXTRA", quantity: extra.quantity, date: startDate, unitAmountCents: extra.unitAmountCents, lineTotalCents: extra.quantity * extra.unitAmountCents });
  }
  const subtotalCents = lines.reduce((sum, item) => sum + item.lineTotalCents, 0);
  if (!Number.isSafeInteger(subtotalCents) || subtotalCents < 1 || subtotalCents > 100000000) fail("El importe de la cotización no es válido.");
  let discountCents = 0, discountReason = "";
  if (admin && input.discount) {
    const { type, value } = input.discount;
    if (!["PERCENT", "AMOUNT"].includes(type) || !Number.isInteger(value) || value < 0 || (type === "PERCENT" && value > 10000)) fail("Revisa el descuento.");
    discountCents = type === "PERCENT" ? Math.round(subtotalCents * value / 10000) : value;
    if (discountCents >= subtotalCents) fail("El descuento debe ser menor al subtotal.");
    discountReason = text(input.discount.reason, 200);
  }
  const totalCents = subtotalCents - discountCents;
  const depositCents = admin && raw.depositCents != null ? raw.depositCents : null;
  if (depositCents != null && (!Number.isInteger(depositCents) || depositCents < 0 || depositCents > totalCents)) fail("El anticipo no puede superar el total.");
  const details = {
    startDate, endDate, adults: raw.adults, childrenAges, pickup,
    pickupTime: admin ? text(raw.pickupTime, 80) : "Hora por confirmar",
    returnPlace: admin ? text(raw.returnPlace) : "Lugar por confirmar",
    returnTime: admin ? text(raw.returnTime, 80) : "Hora por confirmar",
    hotel: text(raw.hotel) || (items.some(item => item.kind === "BUNDLE") ? "Hotel por confirmar" : "Sin hospedaje incluido"),
    rooms: text(raw.rooms, 200) || "No aplica / por confirmar",
    duration: (Math.round((Date.parse(endDate) - Date.parse(startDate)) / DAY) + 1) + " día(s) / " + Math.round((Date.parse(endDate) - Date.parse(startDate)) / DAY) + " noche(s)",
    included: admin ? text(raw.included, 2000) : "",
    excluded: admin ? text(raw.excluded, 2000) : "Servicios y actividades no especificados en esta cotización.",
    paymentMethod: admin ? text(raw.paymentMethod, 300) : "Por confirmar con el equipo antes de reservar.",
    paymentDeadline: admin && raw.paymentDeadline ? date(raw.paymentDeadline) : "",
    cancellations: admin ? text(raw.cancellations, 2000) : "Consultar las condiciones aplicables con el equipo antes de reservar. www.sorprendentetour.com/terminos-y-condiciones",
    notes: text(raw.notes, 2000)
  };
  if (!details.included) details.included = lines.filter(line => line.kind !== "EXTRA").map(line => line.name + (line.kind === "TOUR4X4" ? " - " + line.vehicleLabel : line.meal ? " - alimentos en la opción seleccionada" : " - sin alimentos adicionales")).join("\n") + "\nLas inclusiones corresponden a la opción seleccionada; confirmar disponibilidad con el equipo.";
  return {
    id, source, contact, details, items: lines, subtotalCents, discountCents, discountReason, totalCents,
    depositCents, balanceCents: depositCents == null ? null : totalCents - depositCents,
    currency: "MXN", createdAt: new Date(now).toISOString(), expiresAt: new Date(now + 5 * DAY).toISOString(),
    validityDays: 5, templateVersion: "2026-12-quote-v1"
  };
}
module.exports = { buildQuote, localDate };
