import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { PayPalButtons, PayPalScriptProvider, usePayPalScriptReducer } from "@paypal/react-paypal-js";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import ShopListItem from "../../components/ShopListItem/ShopListItem";
import { useCartContext } from "../../context/CartContext";
import { WhatsAppLink } from "../../components/booking/BookingIntro";
import { cartInput, completeCheckout, formatMoney, loadCheckoutSession, orderWhatsAppUrl, prepareCheckout, readCheckoutStatus, receiptItems, saveCheckoutSession } from "../../utils/guestCheckout";
import "./Shop.scss";
import { isPreview } from "../../utils/previewMode";

function PaymentButtons({ session, onApprove, onCancel, onError, onRetry }) {
  const [{ isPending, isRejected }] = usePayPalScriptReducer();
  if (isRejected) return <div className="checkout-feedback"><p>No se pudieron cargar las opciones de pago.</p><button type="button" className="button button-outline" onClick={onRetry}>Reintentar pago</button></div>;
  return <div className="payment-buttons">{isPending && <p role="status">Cargando opciones de pago…</p>}<PayPalButtons style={{ layout: "vertical", label: "pay" }} createOrder={() => Promise.resolve(session.paymentId)} onApprove={onApprove} onCancel={onCancel} onError={onError} /></div>;
}
function OrderReceipt({ receipt, onContinue }) {
  const items = receiptItems(receipt);
  return (
    <section className="order-receipt content-width" aria-labelledby="receipt-title">
      <CheckCircleRoundedIcon className="receipt-check" aria-hidden="true" />
      <p className="eyebrow">Gracias por elegir Sorprendente Tour</p>
      <h2 id="receipt-title">{isPreview ? "Pedido de prueba completado" : "Pago recibido, pedido registrado"}</h2>
      <p className="receipt-email">{isPreview ? <>Esta es una demostración para <strong>{receipt.email}</strong>. No se hizo ningún cobro ni se enviaron correos o mensajes.</> : <>La confirmación se enviará a <strong>{receipt.email}</strong>. El equipo también recibirá el pedido para coordinar tu recorrido.</>}</p>
      <dl className="receipt-reference"><div><dt>Número de pedido</dt><dd>{receipt.id}</dd></div><div><dt>{isPreview ? "Referencia de prueba" : "Referencia de PayPal"}</dt><dd>{receipt.paymentId}</dd></div><div><dt>Celular de contacto</dt><dd>{receipt.phone}</dd></div></dl>
      <div className="receipt-items">{items.map((item, index) => <ShopListItem key={item.productId + "-" + index} item={item} index={index} readOnly />)}</div>
      <p className="receipt-total">{isPreview ? "Total de ejemplo" : "Total pagado"} <strong>{formatMoney(receipt.totalCents)} MXN</strong></p>
      <p>Conserva tu número de pedido. El equipo confirmará contigo la fecha, el horario y el punto de encuentro.</p>
      <div className="button-row">{!isPreview && <a className="button button-primary" href={orderWhatsAppUrl(receipt)} target="_blank" rel="noopener noreferrer">Compartir pedido por WhatsApp con la empresa</a>}<button type="button" className="button button-outline" onClick={onContinue}>Seguir explorando</button></div>
      {!isPreview && <p className="receipt-note">El botón de WhatsApp abre tu resumen para que puedas enviarlo.</p>}
    </section>
  );
}
export default function Shop() {
  const { cart, setCart, ready } = useCartContext();
  const [contact, setContact] = useState({ email: "", phone: "", name: "" });
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [session, setSession] = useState(null);
  const [receipt, setReceipt] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [reviewedPrice, setReviewedPrice] = useState(false);
  const [sdkAttempt, setSdkAttempt] = useState(0);
  const loaded = useRef(false), captureRequest = useRef(null);
  const navigate = useNavigate();
  const cartTotalCents = Math.round(cart.reduce((sum, item) => sum + item.price, 0) * 100);
  const displayItems = session ? receiptItems(session) : cart;
  const totalCents = session?.totalCents ?? cartTotalCents;

  function acceptReceipt(result, active) {
    const purchased = new Set(active.cartItemIds || []);
    setCart(previous => previous.filter(item => !purchased.has(item.cartItemId)));
    setReceipt(result); setSession(null); setError("");
    saveCheckoutSession({ receipt: result });
  }
  useEffect(() => {
    if (!ready || loaded.current) return;
    loaded.current = true;
    const saved = loadCheckoutSession();
    if (saved?.receipt?.status === "APPROVED" && !cart.length) { setReceipt(saved.receipt); return; }
    if (saved?.receipt) { saveCheckoutSession(null); return; }
    if (!saved?.orderId || !saved?.checkoutToken || !saved?.paymentId) return;
    setSession(saved); setContact({ email: saved.email, phone: saved.phone, name: "" });
    readCheckoutStatus(saved).then(result => {
      if (result.status === "APPROVED") acceptReceipt(result, saved);
    }).catch(() => setNotice("Tienes un pedido en curso. Puedes comprobar el estado con tu referencia."));
    // Restore only once after the cart has been recovered from this browser tab.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  const submitContact = async event => {
    event.preventDefault();
    if (busy || !cart.length) return;
    setBusy(true); setError(""); setNotice("");
    try {
      const prepared = await prepareCheckout({ contact, acceptedTerms, items: cartInput(cart), expectedTotalCents: cartTotalCents });
      const next = { ...prepared, cartItemIds: cart.map(item => item.cartItemId), approvalSeen: false };
      setSession(next); setReviewedPrice(!prepared.priceChanged); saveCheckoutSession(next);
    } catch (failure) { setError(failure.message); }
    finally { setBusy(false); }
  };
  const confirmPayment = () => {
    if (captureRequest.current) return captureRequest.current;
    const active = { ...session, approvalSeen: true };
    setSession(active); saveCheckoutSession(active); setBusy(true); setError(""); setNotice("");
    captureRequest.current = completeCheckout(active).then(result => {
      if (result.status !== "APPROVED") throw new Error("El pago todavía está en proceso. Comprueba su estado en unos momentos.");
      acceptReceipt(result, active);
    }).catch(failure => { setError(failure.message); }).finally(() => { setBusy(false); captureRequest.current = null; });
    return captureRequest.current;
  };
  const editOrder = () => {
    if (session?.approvalSeen || busy) return;
    setSession(null); setError(""); setNotice(""); saveCheckoutSession(null);
  };
  const continueExploring = () => { saveCheckoutSession(null); setReceipt(null); navigate("/tours"); };

  return (
    <div className="checkout-page">
      <header className="page-hero"><div className="content-width"><p className="eyebrow">Tu aventura está por comenzar</p><h1>Tu carrito de recorridos</h1><p>Compra con tu correo y celular. Te enviaremos la confirmación sin necesidad de crear una cuenta.</p></div></header>
      {receipt ? <OrderReceipt receipt={receipt} onContinue={continueExploring} /> : !ready ? <div className="content-width section-space" role="status">Recuperando tu carrito…</div> : !cart.length && !session ? <section className="checkout-empty content-width section-space"><h2>Tu próxima aventura te espera</h2><p>Agrega un tour, un paquete o una ruta 4x4 para continuar.</p><Link className="button button-primary" to="/tours">Explorar recorridos</Link></section> : (
        <div className="checkout-grid content-width">
          <section className="checkout-panel" aria-labelledby="cart-title"><div className="checkout-panel-heading"><p className="eyebrow">01 · Tu selección</p><h2 id="cart-title">{displayItems.length} {displayItems.length === 1 ? "recorrido" : "recorridos"} en tu pedido</h2></div><div>{displayItems.map((item, index) => <ShopListItem key={item.cartItemId || item.productId + "-" + index} item={item} index={index} readOnly={Boolean(session)} />)}</div><div className="checkout-total"><span>{session ? "Total verificado" : "Total"}</span><strong>{formatMoney(totalCents)} <small>MXN</small></strong></div><p className="checkout-assistance">¿Tienes dudas sobre fechas o disponibilidad? <Link to="/contacto">Habla con nuestro equipo</Link>.</p></section>
          <section className="checkout-panel checkout-contact" aria-labelledby="contact-title">
            <p className="eyebrow">02 · {session ? "Pago" : "Tus datos de contacto"}</p>
            <h2 id="contact-title">{session ? "Confirma tu compra" : "¿A dónde enviamos tu pedido?"}</h2>
            {session ? <div className="checkout-payment-step"><div className="checkout-contact-summary"><p>Correo: <strong>{session.email}</strong></p><p>Celular: <strong>{session.phone}</strong></p>{!session.approvalSeen && <button type="button" className="text-link" onClick={editOrder} disabled={busy}>Editar datos o pedido</button>}</div>
              {session.priceChanged && <div className="checkout-price-review"><p>Actualizamos el total con las tarifas vigentes. Revisa tu pedido antes de pagar.</p><label><input type="checkbox" checked={reviewedPrice} onChange={event => setReviewedPrice(event.target.checked)} /> Confirmo el total de {formatMoney(totalCents)} MXN.</label></div>}
              {session.approvalSeen ? <div className="checkout-recovery"><p>Estamos comprobando tu pago. Conserva tu referencia y evita realizar otro pago mientras se confirma.</p><p className="checkout-order-reference">Pedido: {session.orderId}</p><button className="button button-primary" type="button" disabled={busy} onClick={confirmPayment}>{busy ? "Comprobando pago…" : "Comprobar pago"}</button></div> : (!session.priceChanged || reviewedPrice) && (isPreview ? <div className="preview-payment"><p>Revisa el nuevo flujo de compra con un pedido de demostración. No se abrirá PayPal ni se realizará un cobro.</p><button className="button button-primary" type="button" disabled={busy} onClick={confirmPayment}>Confirmar pedido de prueba (sin cobro)</button></div> : <PayPalScriptProvider key={session.paymentId + "-" + sdkAttempt} options={{ clientId: session.paypalClientId, currency: "MXN", locale: "es_MX", intent: "capture" }}><PaymentButtons session={session} onApprove={confirmPayment} onCancel={() => setNotice("El pago se canceló. Tu pedido sigue aquí y puedes continuar cuando quieras.")} onError={() => setError("No pudimos completar el pago. Reintenta con PayPal o consulta al equipo.")} onRetry={() => setSdkAttempt(value => value + 1)} /></PayPalScriptProvider>)}
            </div> : <form className="checkout-contact-form" onSubmit={submitContact} aria-busy={busy}><p>Solo necesitamos tus datos para enviarte la confirmación y coordinar tu recorrido.</p><label htmlFor="checkout-email">Correo electrónico<input id="checkout-email" name="email" type="email" autoComplete="email" required maxLength={254} value={contact.email} onChange={event => setContact({ ...contact, email: event.target.value })} disabled={busy} placeholder="tu@correo.com" /></label><div className="checkout-field"><label htmlFor="checkout-phone">Número de celular<input id="checkout-phone" aria-describedby="checkout-phone-help" name="phone" type="tel" inputMode="tel" autoComplete="tel" required maxLength={24} value={contact.phone} onChange={event => setContact({ ...contact, phone: event.target.value })} disabled={busy} placeholder="444 123 4567" /></label><p className="checkout-field-help" id="checkout-phone-help">10 dígitos en México o incluye tu código de país.</p></div><label htmlFor="checkout-name">Nombre <span className="checkout-optional">(opcional)</span><input id="checkout-name" name="name" autoComplete="name" maxLength={100} value={contact.name} onChange={event => setContact({ ...contact, name: event.target.value })} disabled={busy} /></label><label className="checkout-terms"><input name="terms" type="checkbox" checked={acceptedTerms} onChange={event => setAcceptedTerms(event.target.checked)} required disabled={busy} /><span>Revisé mi selección y acepto los <Link to="/terminos-y-condiciones" target="_blank" rel="noopener noreferrer">términos y condiciones</Link>.</span></label><button type="submit" className="button button-primary" disabled={busy}>{busy ? "Preparando tu pedido…" : "Continuar al pago"}</button></form>}
            {error && <div className="checkout-feedback checkout-error" role="alert"><p>{error}</p><WhatsAppLink className="text-link" placement="checkout-error">Pedir ayuda por WhatsApp →</WhatsAppLink></div>}
            {notice && <p className="checkout-feedback" role="status">{notice}</p>}
            <p className="checkout-payment-note"><LockOutlinedIcon aria-hidden="true" /> {isPreview ? "Demostraci?n: sin cobros, correos ni mensajes reales." : "El pago se procesa con PayPal. Tu pedido se registra al confirmar el pago."}</p>
          </section>
        </div>
      )}
    </div>
  );
}
