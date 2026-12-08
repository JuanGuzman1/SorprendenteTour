function escapeHtml(value) { return String(value).replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char])); }
const money = cents => new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" }).format(cents / 100);
function describeItem(item) {
  const options = item.kind === "TOUR4X4" ? item.vehicleLabel : (item.meal ? "Alimentos incluidos" : "Sin alimentos adicionales");
  const travel = item.travelNote || (item.departure === "xilitla" ? "Xilitla" : "Ciudad Valles");
  const childRates = item.rates
    ? item.rates.slice(1).map(rate => `${rate.quantity} de ${rate.unit}${rate.cents === 0 ? " sin costo" : " con tarifa infantil"}`)
    : item.childQuantity > 0 ? [`${item.childQuantity} de 8 a 10 años con tarifa infantil`] : [];
  const quantity = item.quantity + (item.kind === "TOUR4X4" ? " vehículo(s)" : " persona(s)");
  return [item.name, travel, quantity, ...childRates, options].filter(Boolean).join(" · ");
}
function buildEmail(order, settings, companyCopy) {
  if (!settings.email?.sender || !settings.email?.company) throw new Error("EMAIL_NOT_CONFIGURED");
  const items = JSON.parse(order.cartJson);
  const reference = order.id;
  const subject = (companyCopy ? "Compra recibida · " : "Tu pedido · ") + reference + " | Sorprendente Tour";
  const lines = items.map(item => describeItem(item) + " · " + money(item.lineTotalCents));
  const introduction = companyCopy ? "Se confirmó una compra en la página." : "Tu pago fue recibido y tu pedido quedó registrado.";
  const contact = "Cliente: " + (order.name || "Viajero") + "\nCorreo: " + order.email + "\nCelular: " + order.phone;
  const text = introduction + "\n\nPedido: " + reference + "\n" + contact + "\n\n" + lines.join("\n") + "\n\nTotal pagado: " + money(order.totalCents) + " MXN\nReferencia de PayPal: " + order.paymentId + "\n\nEl equipo confirmará contigo fecha, horario y punto de encuentro. Conserva este correo.\nContacto: " + settings.email.company;
  const html = '<!doctype html><html lang="es-MX"><body style="margin:0;background:#f0f6f0;font-family:Arial,sans-serif;color:#173e37"><div style="max-width:620px;margin:24px auto;background:#fff;padding:28px;border-radius:14px"><h1 style="font-size:26px;color:#075448">Sorprendente Tour</h1><p>' + escapeHtml(introduction) + '</p><h2 style="font-size:18px">Pedido ' + escapeHtml(reference) + '</h2><p style="line-height:1.7">' + escapeHtml(contact).replace(/\n/g,"<br>") + '</p>' + lines.map(line => '<div style="padding:14px 0;border-bottom:1px solid #dce7df;line-height:1.7">' + escapeHtml(line) + '</div>').join("") + '<p style="font-size:22px;font-weight:bold">Total pagado: ' + escapeHtml(money(order.totalCents)) + ' MXN</p><p>Referencia de PayPal: ' + escapeHtml(order.paymentId) + '</p><p style="line-height:1.7">El equipo confirmará contigo fecha, horario y punto de encuentro. Conserva este correo.</p><p>' + escapeHtml(settings.email.company) + '</p></div></body></html>';
  return { from: settings.email.sender, to: companyCopy ? settings.email.company : order.email, replyTo: companyCopy ? order.email : settings.email.company, subject, text, html };
}
function buildWhatsApp(order, settings) {
  const config = settings.whatsapp || {};
  if (!/^\d{8,15}$/.test(config.recipient || "") || !/^\d{1,50}$/.test(config.phoneNumberId || "") || !/^v\d+\.\d+$/.test(config.apiVersion || "") || !/^[a-z0-9_]+$/.test(config.templateName || "") || !config.accessToken) throw new Error("WHATSAPP_NOT_CONFIGURED");
  const items = JSON.parse(order.cartJson);
  const summary = items.map(describeItem).join("; ").slice(0,900);
  return {
    apiVersion: config.apiVersion, phoneNumberId: config.phoneNumberId, accessToken: config.accessToken,
    body: {
      messaging_product: "whatsapp", to: config.recipient, type: "template",
      template: { name: config.templateName, language: { code: config.language || "es_MX" }, components: [{ type: "body", parameters: [order.id, order.email, order.phone, money(order.totalCents) + " MXN", summary].map(text => ({ type: "text", text })) }] },
    },
  };
}
function createNotificationHandler({ store, getSettings, sendEmail, sendWhatsApp, log = () => {} }) {
  async function notify(id) {
    const order = await store.get(id);
    if (!order || order.status !== "APPROVED") return;
    const settings = await getSettings();
    const channels = ["customerEmail", "companyEmail", "companyWhatsApp"];
    const outcomes = await Promise.allSettled(channels.map(async channel => {
      if (order[channel + "Status"] === "SENT") return;
      if (channel === "companyWhatsApp" && settings.whatsapp?.enabled !== true) {
        await store.markDisabled(id, channel);
        return;
      }
      const claim = await store.claim(id, channel);
      if (!claim) {
        const current = await store.get(id);
        if (current?.[channel + "Status"] === "SENT") return;
        throw new Error("NOTIFICATION_BUSY");
      }
      try {
        const result = channel === "companyWhatsApp"
          ? await sendWhatsApp(buildWhatsApp(order, settings))
          : await sendEmail(buildEmail(order, settings, channel === "companyEmail"));
        await store.markSent(id, channel, claim, result.id);
      } catch (error) {
        await store.release(id, channel, claim).catch(() => {});
        log({ orderId: id, channel, code: "NOTIFICATION_FAILED" });
        throw error;
      }
    }));
    if (outcomes.some(outcome => outcome.status === "rejected")) throw new Error("NOTIFICATIONS_PENDING");
  }
  return async event => {
    if (event.orderId && !event.Records) { await notify(event.orderId); return { status: "done" }; }
    const batchItemFailures = [];
    for (const record of event.Records || []) {
      const next = record.dynamodb?.NewImage;
      const previous = record.dynamodb?.OldImage;
      if (record.eventName !== "MODIFY" || next?.status?.S !== "APPROVED" || previous?.status?.S === "APPROVED") continue;
      try { await notify(next.id.S); }
      catch (error) { batchItemFailures.push({ itemIdentifier: record.dynamodb.SequenceNumber }); }
    }
    return { batchItemFailures };
  };
}
module.exports = { createNotificationHandler, buildEmail, buildWhatsApp };
