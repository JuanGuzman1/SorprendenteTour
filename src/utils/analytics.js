import { isPreview } from "./previewMode";
export function trackWhatsApp(experience = "consulta-general", placement = "ficha") {
  if (isPreview) return;
  if (typeof window === "undefined" || typeof window.gtag !== "function") return;
  const details = {
    tour_id: experience,
    page_path: window.location.pathname,
    placement
  };
  window.gtag("event", "whatsapp_click", details);
  window.gtag("event", "conversion", {
    send_to: "AW-834809898/3dnhCNClhqgYEKrgiI4D",
    ...details
  });
}
export function whatsappUrl(experience, vehicleSelection) {
  const subject = experience ? `${experience.name}, ${experience.destination}.` : "tours en la Huasteca Potosina.";
  const selection = vehicleSelection ? ` Vehículo: ${vehicleSelection.name}. Unidades: ${vehicleSelection.quantity}.` : "";
  return `https://wa.me/524441890212?text=${encodeURIComponent(`Hola, quiero consultar ${vehicleSelection ? "la tarifa y disponibilidad" : "disponibilidad"} para ${subject}${selection} Fecha: __. Adultos: __. Niños: __. Salida desde: ${experience?.city || "__"}.`)}`;
}
export function configureAnalytics() {
  if (isPreview) return;
  const id = process.env.REACT_APP_GA4_MEASUREMENT_ID;
  if (id && /^G-[A-Z0-9]+$/.test(id) && typeof window.gtag === "function") window.gtag("config", id, {
    send_page_view: false
  });
}
export function trackPageView(title) {
  if (isPreview) return;
  const id = process.env.REACT_APP_GA4_MEASUREMENT_ID;
  if (id && /^G-[A-Z0-9]+$/.test(id) && typeof window.gtag === "function") window.gtag("event", "page_view", {
    send_to: id,
    page_title: title,
    page_location: window.location.href,
    page_path: window.location.pathname
  });
}
