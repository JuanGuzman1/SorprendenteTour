import React, { useCallback, useEffect, useState } from "react";
import { Auth } from "aws-amplify";
import { isPreview } from "../utils/previewMode";
import { downloadQuote, quoteRequest } from "./client";
import { formatMoney } from "../utils/guestCheckout";
import QuoteAdminEditor from "./QuoteAdminEditor";
import "./Quotes.scss";
const ADMIN_GROUP = "QuotationAdmins";
export default function QuoteAdmin() {
  const [token, setToken] = useState(isPreview ? "DEMO-ONLY" : ""), [checking, setChecking] = useState(!isPreview), [error, setError] = useState("");
  const [email, setEmail] = useState(""), [password, setPassword] = useState(""), [challenge, setChallenge] = useState(null), [code, setCode] = useState("");
  const [busy, setBusy] = useState(false), [items, setItems] = useState([]), [nextToken, setNextToken] = useState(null), [showEditor, setShowEditor] = useState(false);
  const session = useCallback(async () => {
    const current = await Auth.currentSession();
    if (!(current.getIdToken().payload["cognito:groups"] || []).includes(ADMIN_GROUP)) throw new Error("Tu usuario no pertenece al grupo administrativo de cotizaciones.");
    setToken(current.getIdToken().getJwtToken());
  }, []);
  useEffect(() => { if (!isPreview) session().catch(() => {}).finally(() => setChecking(false)); }, [session]);
  const load = useCallback(async (cursor = null) => {
    if (!token) return;
    try { const result = await quoteRequest("listAdminQuotes", { adminToken: token, nextToken: cursor }); setItems(previous => cursor ? [...previous, ...result.items] : result.items); setNextToken(result.nextToken); }
    catch (error) { setError(error.message); }
  }, [token]);
  useEffect(() => { load(); }, [load]);
  async function login(event) {
    event.preventDefault(); setBusy(true); setError("");
    try {
      let user;
      if (challenge?.challengeName === "NEW_PASSWORD_REQUIRED") user = await Auth.completeNewPassword(challenge, password);
      else if (challenge) user = await Auth.confirmSignIn(challenge, code, challenge.challengeName);
      else user = await Auth.signIn(email.trim(), password);
      if (user.challengeName) { setChallenge(user); setPassword(""); setCode(""); }
      else { await session(); setPassword(""); setChallenge(null); }
    } catch (error) { setError(error.message?.includes("grupo administrativo") ? error.message : "No se pudo iniciar sesión. Revisa tus datos y la configuración del usuario."); }
    finally { setBusy(false); }
  }
  async function action(field, id) {
    setBusy(true); setError("");
    try { const result = await quoteRequest(field, { id, adminToken: token }); if (field === "getAdminQuote") await downloadQuote(result); else await load(); }
    catch (error) { setError(error.message); } finally { setBusy(false); }
  }
  if (checking) return <section className="content-width quote-admin"><h1>Administración de cotizaciones</h1><p role="status">Comprobando acceso…</p></section>;
  return <section className="content-width quote-admin">
    <div className="quote-admin-toolbar"><div><p className="eyebrow">Sorprendente Tour</p><h1>Administración de cotizaciones</h1></div>{token && !isPreview && <button type="button" className="button button-outline" onClick={async () => { await Auth.signOut(); setToken(""); setItems([]); setShowEditor(false); }}>Cerrar sesión administrativa</button>}</div>
    {isPreview && <p className="quote-notice">Panel de demostración: el historial se guarda solo en esta pestaña. Puedes generar PDF de ejemplo con descuentos. No se envían correos ni se accede a datos reales.</p>}
    {!token ? <form className="admin-login" onSubmit={login}><h2>Acceso del personal</h2><p>Se requiere un usuario de Cognito incluido en el grupo {ADMIN_GROUP}.</p>{!challenge && <label>Correo del administrador<input autoComplete="username" type="email" required value={email} onChange={event => setEmail(event.target.value)} /></label>}{!challenge || challenge.challengeName === "NEW_PASSWORD_REQUIRED" ? <label>{challenge ? "Nueva contraseña" : "Contraseña"}<input autoComplete={challenge ? "new-password" : "current-password"} type="password" required value={password} onChange={event => setPassword(event.target.value)} /></label> : <label>Código de verificación<input autoComplete="one-time-code" required value={code} onChange={event => setCode(event.target.value)} /></label>}<button type="submit" className="button button-primary" disabled={busy}>{busy ? "Comprobando…" : "Ingresar al panel"}</button></form> : <>
      <button type="button" className="button button-primary" onClick={() => setShowEditor(value => !value)}>{showEditor ? "Ocultar formulario" : "Nueva cotización personalizada"}</button>
      {showEditor && <QuoteAdminEditor adminToken={token} onCreated={() => load()} />}
      <h2>Historial de cotizaciones</h2><p className="quote-help">La fecha de vigencia se conserva al descargar o reenviar. Las cotizaciones vencidas permanecen en el historial.</p>
      <button type="button" className="text-link" onClick={() => load()}>Actualizar historial</button>
      <div className="quote-history">{items.length ? items.map(item => {
        const doc = JSON.parse(item.documentJson), expired = Date.now() > Date.parse(item.expiresAt);
        return <article key={item.id}><div><h3>{item.id}</h3><p>{doc.contact.name} · {doc.contact.email}</p><p>{doc.source === "ADMIN" ? "Personalizada" : "Desde el sitio"} · {formatMoney(doc.totalCents)} MXN</p><p>{expired ? "Vencida" : "Vigente"} hasta {new Date(item.expiresAt).toLocaleString("es-MX", { timeZone: "America/Mexico_City" })}</p><p>Correo: {item.emailStatus === "SENT" ? "Enviado" : item.emailStatus === "DISABLED" ? "Demostración" : "Pendiente"}</p></div><div className="button-row"><button type="button" className="button button-outline" disabled={busy} onClick={() => action("getAdminQuote", item.id)}>Descargar PDF</button>{!["SENT", "DISABLED"].includes(item.emailStatus) && <button type="button" className="button button-outline" disabled={busy} onClick={() => action("retryAdminQuoteEmail", item.id)}>Reintentar correo</button>}</div></article>;
      }) : <p className="quote-notice">Todavía no hay cotizaciones para mostrar.</p>}</div>
      {nextToken && <button type="button" className="button button-outline" onClick={() => load(nextToken)}>Ver más cotizaciones</button>}
    </>}
    {error && <p className="quote-error" role="alert">{error}</p>}
  </section>;
}
