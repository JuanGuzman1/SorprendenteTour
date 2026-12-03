const fs = require("fs");
const file = process.argv[2];
if (!file) { console.error("Indica la ruta de un JSON privado de configuración. Puedes partir de checkout-settings.example.json."); process.exit(1); }
let config;
try { config = JSON.parse(fs.readFileSync(file,"utf8")); } catch { console.error("No se pudo leer un JSON válido de configuración."); process.exit(1); }
const missing = [];
const email = value => typeof value === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
if (!config.paypal?.clientId) missing.push("paypal.clientId");
if (!config.paypal?.secret) missing.push("paypal.secret");
if (!["https://api-m.sandbox.paypal.com","https://api-m.paypal.com"].includes(config.paypal?.baseUrl)) missing.push("paypal.baseUrl");
if (!email(config.email?.sender)) missing.push("email.sender");
if (!email(config.email?.company)) missing.push("email.company");
if (config.whatsapp?.enabled === true) {
  if (!/^\d{8,15}$/.test(config.whatsapp.recipient || "")) missing.push("whatsapp.recipient");
  if (!/^\d+$/.test(config.whatsapp.phoneNumberId || "")) missing.push("whatsapp.phoneNumberId");
  if (!config.whatsapp.accessToken) missing.push("whatsapp.accessToken");
  if (!/^v\d+\.\d+$/.test(config.whatsapp.apiVersion || "")) missing.push("whatsapp.apiVersion");
  if (!/^[a-z0-9_]+$/.test(config.whatsapp.templateName || "")) missing.push("whatsapp.templateName");
}
if (missing.length) { console.error("Completa o revisa: " + missing.join(", ")); process.exit(1); }
console.log("Estructura de configuración válida. No se mostraron credenciales ni se enviaron mensajes.");
console.log(config.whatsapp?.enabled ? "WhatsApp automático habilitado en la configuración; requiere una plantilla aprobada y credenciales activas." : "WhatsApp automático deshabilitado. El resumen manual del pedido sigue disponible.");
