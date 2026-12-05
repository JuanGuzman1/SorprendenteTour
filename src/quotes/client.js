import { API } from "../utils/apiClient";
import * as operations from "../graphql/quotes";
export function quotationToken() {
  const bytes = new Uint8Array(32); window.crypto.getRandomValues(bytes);
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
export function quoteContact(value) {
  let phone = value.phone.replace(/[\s()+.-]/g, "");
  if (/^\d{10}$/.test(phone)) phone = "52" + phone;
  if (!/^\d{8,15}$/.test(phone) || phone.startsWith("0")) throw new Error("Revisa el celular y el código de país.");
  return { name: value.name.trim(), email: value.email.trim().toLowerCase(), phone: "+" + phone };
}
export function quoteItems(items) {
  return items.map(({ productId, kind, departure, quantity, meal, vehicle }) => ({ productId, kind, departure, quantity, meal: Boolean(meal), vehicle: vehicle || null }));
}
export async function quoteRequest(field, variables) {
  try {
    const response = await API.graphql({ query: operations[field], variables, authMode: "API_KEY" });
    if (response.errors?.length || !response.data?.[field]) throw response;
    return response.data[field];
  } catch (error) {
    const detail = error?.errors?.map(error => error.message).join(" ") || error.message || "";
    if (detail.includes("INVALID_QUOTE:") || detail.includes("INVALID_CONTACT:")) throw new Error(detail.split(/INVALID_QUOTE:|INVALID_CONTACT:/).pop().slice(0, 250));
    if (/UNAUTHORIZED|Unauthorized|ADMIN_REQUIRED/.test(detail)) throw new Error("Tu sesión administrativa venció o no tiene permisos. Vuelve a ingresar.");
    if (detail.includes("QUOTE_RATE_LIMIT")) throw new Error("Ya generaste varias cotizaciones. Espera un momento antes de solicitar otra.");
    throw new Error("No pudimos completar la cotización. Conserva tus datos e inténtalo de nuevo.");
  }
}
export async function downloadQuote(result) {
  let bytes;
  if (result.pdfBase64) bytes = Uint8Array.from(atob(result.pdfBase64), char => char.charCodeAt(0));
  else {
    const [module, logo] = await Promise.all([import("./pdf.js"), fetch("/assets/logo.png")]);
    if (!logo.ok) throw new Error("No pudimos cargar el logotipo. Vuelve a descargar el PDF.");
    bytes = await module.default.renderQuotePdf(JSON.parse(result.documentJson), await logo.arrayBuffer());
  }
  const url = URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
  const link = document.createElement("a"); link.href = url; link.download = result.id + ".pdf";
  document.body.appendChild(link); link.click(); link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30000);
}
export const emptyQuoteDetails = () => ({ startDate: "", endDate: "", adults: 2, childrenAgesText: "", pickup: "", pickupTime: "", returnPlace: "", returnTime: "", hotel: "", rooms: "", notes: "", included: "", excluded: "", paymentMethod: "", paymentDeadline: "", cancellations: "", deposit: "" });
export function detailsInput(value, quantity, vehicle, admin = false) {
  const ages = value.childrenAgesText.trim() ? value.childrenAgesText.split(",").map(age => Number(age.trim())) : [];
  if (ages.some(age => !Number.isInteger(age) || age < 0 || age > 17) || value.childrenAgesText.split(",").some(part => value.childrenAgesText.trim() && !part.trim())) throw new Error("Indica edades de 0 a 17 separadas por comas.");
  return JSON.stringify({ ...value, endDate: value.endDate || value.startDate, childrenAges: ages, adults: admin || vehicle ? Number(value.adults) : quantity - ages.length, depositCents: admin && value.deposit !== "" ? Math.round(Number(value.deposit) * 100) : null });
}
