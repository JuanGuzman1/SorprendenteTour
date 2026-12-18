import React, { useEffect, useRef, useState } from "react";
import QuoteFields from "./QuoteFields";
import { detailsInput, downloadQuote, emptyQuoteDetails, quotationToken, quoteContact, quoteItems, quoteRequest } from "./client";
import { isPreview } from "../utils/previewMode";
import { bundlesIDs } from "../data/bundlesIDs";
import { cartInquiryWhatsAppUrl } from "../utils/guestCheckout";
import "./Quotes.scss";
export default function QuoteRequest({ item, totalCents }) {
  const [open, setOpen] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState("");
  const [contact, setContact] = useState({ name: "", email: "", phone: "" });
  const [details, setDetails] = useState(emptyQuoteDetails), [result, setResult] = useState(null);
  const dialog = useRef(null), key = useRef(null);
  function updateDetails(value) {
    const nights = item.kind === "BUNDLE" ? Object.values(bundlesIDs).indexOf(item.productId) + 2 : 0;
    if (nights > 0 && value.startDate && value.startDate !== details.startDate && !details.endDate) {
      value = { ...value, endDate: new Date(Date.parse(value.startDate + "T12:00:00Z") + nights * 86400000).toISOString().slice(0, 10) };
    }
    setDetails(value);
  }
  useEffect(() => {
    if (open) { dialog.current?.showModal?.(); key.current = quotationToken(); setResult(null); setError(""); }
    else dialog.current?.close?.();
  }, [open]);
  async function submit(event) {
    event.preventDefault(); if (busy || result) return;
    setBusy(true); setError("");
    try {
      key.current = key.current || quotationToken();
      const next = await quoteRequest("createGuestQuote", { input: { contact: quoteContact(contact), items: quoteItems([item]), detailsJson: detailsInput(details, item.quantity, item.kind === "TOUR4X4"), idempotencyToken: key.current } });
      setResult(next); await downloadQuote(next);
    } catch (error) { setError(error.message); }
    finally { setBusy(false); }
  }
  async function retry() {
    setBusy(true); setError("");
    try { setResult(await quoteRequest("retryQuoteEmail", { input: { id: result.id, accessToken: key.current } })); }
    catch (error) { setError(error.message); } finally { setBusy(false); }
  }
  if (isPreview) return <a className="button button-outline quote-open" href={cartInquiryWhatsAppUrl([{ ...item, lineTotalCents: totalCents }])} target="_blank" rel="noopener noreferrer">Solicitar cotización por WhatsApp</a>;
  return <>
    <button type="button" className="button button-outline quote-open" onClick={() => setOpen(true)}>Cotización en PDF · 5 días de vigencia</button>
    <dialog ref={dialog} className="quote-dialog" aria-labelledby="quote-title" onCancel={event => { if (busy) event.preventDefault(); else setOpen(false); }} onClose={() => setOpen(false)}>
      <button type="button" className="quote-close" onClick={() => setOpen(false)} disabled={busy} aria-label="Cerrar cotización">✕</button>
      <p className="eyebrow">Tu viaje, por escrito</p><h2 id="quote-title">Cotiza {item.name}</h2>
      <p className="quote-summary">{item.quantity} {item.kind === "TOUR4X4" ? "vehículo(s)" : "personas"}{item.vehicleLabel && ` · ${item.vehicleLabel}`} · {new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" }).format(totalCents / 100)} MXN</p>
      <p>Completa los datos de tu viaje. La cotización tendrá vigencia de cinco días; los horarios y la disponibilidad se confirman con el equipo.</p>
      <form onSubmit={submit} onChange={() => { if (!busy && !result) key.current = null; }}>
        <fieldset disabled={busy || Boolean(result)}><QuoteFields contact={contact} setContact={setContact} details={details} setDetails={updateDetails} quantity={item.quantity} vehicle={item.kind === "TOUR4X4"} lodging={item.kind === "BUNDLE"} ageRates={item} /></fieldset>
        {!result && <button type="submit" className="button button-primary" disabled={busy}>{busy ? "Generando cotización…" : "Generar PDF y enviar por correo"}</button>}
      </form>
      {result && <section className="quote-result" aria-live="polite"><h3>Cotización {result.id}</h3><p>{result.emailStatus === "DISABLED" ? "Tu PDF está listo para descargar." : result.emailStatus === "SENT" ? "PDF listo y enviado por correo al cliente y a la empresa." : "El PDF está listo. El envío de correo sigue pendiente. Puedes reintentarlo."}</p><div className="button-row"><button type="button" className="button button-primary" onClick={() => downloadQuote(result).catch(error => setError(error.message))}>Descargar PDF</button>{!["SENT", "DISABLED"].includes(result.emailStatus) && <button type="button" className="button button-outline" disabled={busy} onClick={retry}>Reintentar envío por correo</button>}</div></section>}
      {error && <p className="quote-error" role="alert">{error}</p>}
    </dialog>
  </>;
}
