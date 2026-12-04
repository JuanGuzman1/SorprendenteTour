import React, { useRef, useState } from "react";
import QuoteFields from "./QuoteFields";
import QuoteServicePicker from "./QuoteServicePicker";
import { detailsInput, downloadQuote, emptyQuoteDetails, quotationToken, quoteContact, quoteItems, quoteRequest } from "./client";
import { formatMoney } from "../utils/guestCheckout";
export default function QuoteAdminEditor({ adminToken, onCreated }) {
  const [contact, setContact] = useState({ name: "", email: "", phone: "" }), [details, setDetails] = useState(emptyQuoteDetails);
  const [items, setItems] = useState([]), [extras, setExtras] = useState([]), [extra, setExtra] = useState({ name: "", quantity: 1, unit: "servicio(s)", price: "" });
  const [discountType, setDiscountType] = useState("PERCENT"), [discount, setDiscount] = useState("0"), [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false), [error, setError] = useState(""), [result, setResult] = useState(null), key = useRef(null);
  const subtotal = items.reduce((sum, item) => sum + item.estimatedCents, 0) + extras.reduce((sum, item) => sum + item.unitAmountCents * item.quantity, 0);
  const discountCents = discountType === "PERCENT" ? Math.round(subtotal * Number(discount) / 100) : Math.round(Number(discount) * 100);
  async function submit(event) {
    event.preventDefault(); if (busy) return;
    setBusy(true); setError("");
    try {
      if (!items.length) throw new Error("Agrega al menos un recorrido.");
      key.current = key.current || quotationToken();
      const input = { contact: quoteContact(contact), items: quoteItems(items), detailsJson: detailsInput({ ...details, serviceDates: items.map(item => item.date || details.startDate) }, null, false, true), idempotencyToken: key.current, extras, discount: { type: discountType, value: Math.round(Number(discount) * 100), reason } };
      const next = await quoteRequest("createAdminQuote", { input, adminToken });
      setResult(next); key.current = null; onCreated(); await downloadQuote(next);
    } catch (error) { setError(error.message); } finally { setBusy(false); }
  }
  function addExtra() {
    const unitAmountCents = Math.round(Number(extra.price) * 100);
    if (!extra.name.trim() || !Number.isInteger(extra.quantity) || extra.quantity < 1 || !Number.isFinite(unitAmountCents) || unitAmountCents < 1) { setError("Revisa el concepto, cantidad y precio del servicio adicional."); return; }
    setExtras(previous => [...previous, { name: extra.name.trim(), quantity: extra.quantity, unit: extra.unit, unitAmountCents }]); setExtra({ name: "", quantity: 1, unit: "servicio(s)", price: "" }); setError("");
  }
  return <form className="quote-admin-editor" onSubmit={submit} onChange={() => { if (!busy) key.current = null; }}>
    <h2>Nueva cotización personalizada</h2><p>Vigencia fija de cinco días. Las tarifas del catálogo se vuelven a verificar al generar el documento.</p>
    <fieldset disabled={busy}>
      <QuoteFields contact={contact} setContact={setContact} details={details} setDetails={setDetails} admin />
      <QuoteServicePicker onAdd={item => { setItems(previous => [...previous, item]); key.current = null; }} />
      <div className="quote-admin-lines">{items.map((item, index) => <div className="quote-admin-line" key={index}><div><strong>{item.name}</strong><p>{item.quantity} {item.kind === "TOUR4X4" ? "vehículo(s)" : "personas"} · {formatMoney(item.estimatedCents)} MXN</p><label>Fecha del recorrido<input type="date" value={item.date} min={details.startDate} max={details.endDate || undefined} onChange={event => setItems(previous => previous.map((line, lineIndex) => lineIndex === index ? { ...line, date: event.target.value } : line))} /></label></div><button type="button" aria-label={"Quitar " + item.name} onClick={() => setItems(previous => previous.filter((_, lineIndex) => lineIndex !== index))}>✕</button></div>)}</div>
      <h2>Hospedaje, traslados y otros extras</h2><div className="quote-service-picker"><label>Concepto adicional<input maxLength={150} value={extra.name} onChange={event => setExtra({ ...extra, name: event.target.value })} /></label><label>Cantidad del extra<input type="number" min={1} max={999} value={extra.quantity} onChange={event => setExtra({ ...extra, quantity: Number(event.target.value) })} /></label><label>Unidad del extra<input maxLength={30} value={extra.unit} onChange={event => setExtra({ ...extra, unit: event.target.value })} /></label><label>Precio unitario del extra (MXN)<input type="number" min="0.01" step="0.01" value={extra.price} onChange={event => setExtra({ ...extra, price: event.target.value })} /></label></div><button type="button" className="button button-outline" onClick={addExtra} disabled={extras.length >= 10}>Agregar servicio adicional</button>
      <div className="quote-admin-lines">{extras.map((extra, index) => <div className="quote-admin-line" key={index}><div>{extra.name} · {extra.quantity} {extra.unit} · {formatMoney(extra.unitAmountCents * extra.quantity)} MXN</div><button type="button" aria-label={"Quitar extra " + extra.name} onClick={() => setExtras(previous => previous.filter((_, lineIndex) => lineIndex !== index))}>✕</button></div>)}</div>
      <h2>Descuento personalizado</h2><div className="quote-service-picker"><label>Tipo de descuento<select aria-label="Tipo de descuento" value={discountType} onChange={event => setDiscountType(event.target.value)}><option value="PERCENT">Porcentaje (%)</option><option value="AMOUNT">Monto en MXN</option></select></label><label>{discountType === "PERCENT" ? "Porcentaje de descuento" : "Descuento en MXN"}<input type="number" min={0} max={discountType === "PERCENT" ? 99.99 : subtotal / 100} step="0.01" required value={discount} onChange={event => setDiscount(event.target.value)} /></label><label>Concepto del descuento<input maxLength={200} value={reason} onChange={event => setReason(event.target.value)} /></label></div>
      <p className="quote-admin-total">Total estimado: {formatMoney(Math.max(0, subtotal - (Number.isFinite(discountCents) ? discountCents : 0)))} MXN</p>
      <button type="submit" className="button button-primary" disabled={busy || !items.length}>{busy ? "Generando cotización…" : "Generar PDF personalizado y enviar"}</button>
    </fieldset>
    {error && <p className="quote-error" role="alert">{error}</p>}
    {result && <div className="quote-result"><p>Cotización {result.id} generada. {result.emailStatus === "DISABLED" ? "Demostración sin envío de correos." : result.emailStatus === "SENT" ? "Correos enviados al cliente y a la empresa." : "Correo pendiente; puedes reintentarlo desde el historial."}</p><button type="button" className="button button-outline" onClick={() => downloadQuote(result).catch(error => setError(error.message))}>Descargar cotización personalizada</button></div>}
  </form>;
}
