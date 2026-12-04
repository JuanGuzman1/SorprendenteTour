import React, { useEffect, useState } from "react";
import { API, graphqlOperation } from "../utils/apiClient";
import { getBundle, getTour, getTour4x4 } from "../graphql/queries";
import { quoteServices, vehicles } from "./services";
import { formatMoney } from "../utils/guestCheckout";
export default function QuoteServicePicker({ onAdd }) {
  const [selected, setSelected] = useState(0), [departure, setDeparture] = useState("xilitla"), [quantity, setQuantity] = useState(2), [meal, setMeal] = useState(false), [vehicle, setVehicle] = useState("quad");
  const [data, setData] = useState(null), [loading, setLoading] = useState(true);
  const service = quoteServices[selected];
  useEffect(() => {
    let active = true; setLoading(true); setData(null);
    const field = service.kind === "TOUR" ? "getTour" : service.kind === "BUNDLE" ? "getBundle" : "getTour4x4";
    API.graphql(graphqlOperation({ getTour, getBundle, getTour4x4 }[field], { id: service.productId })).then(result => { if (active) setData(result.data[field]); }).catch(() => {}).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [service]);
  const city = service.kind === "TOUR4X4" ? "xilitla" : departure;
  const suffix = city === "xilitla" ? "Xilitla" : "Valles";
  const field = service.kind === "TOUR4X4" ? vehicle : service.kind === "BUNDLE" ? "p" + Math.min(quantity, 5) + "p" + suffix : "ppp" + suffix;
  const unitAmountCents = Math.round((Number(data?.[field]) + (service.kind === "TOUR" && meal ? 200 : 0)) * 100);
  const available = Number.isFinite(unitAmountCents) && unitAmountCents > 0 && Number.isInteger(quantity) && quantity >= (service.kind === "TOUR4X4" ? 1 : 2) && quantity <= 12;
  return <section aria-label="Agregar recorrido a la cotización"><h2>Servicios y tarifas</h2><div className="quote-service-picker">
    <label>Tour o paquete<select aria-label="Tour o paquete" value={selected} onChange={event => { setSelected(Number(event.target.value)); setQuantity(2); }}>{quoteServices.map((service, index) => <option key={service.productId} value={index}>{service.name}</option>)}</select></label>
    <label>Ciudad de salida<select aria-label="Ciudad de salida" value={city} disabled={service.kind === "TOUR4X4"} onChange={event => setDeparture(event.target.value)}><option value="xilitla">Xilitla</option><option value="ciudad-valles">Ciudad Valles</option></select></label>
    <label>{service.kind === "TOUR4X4" ? "Unidades" : "Personas"}<input type="number" min={service.kind === "TOUR4X4" ? 1 : 2} max={12} value={quantity} onChange={event => setQuantity(Number(event.target.value))} /></label>
    {service.kind === "TOUR4X4" && <label>Vehículo<select aria-label="Vehículo" value={vehicle} onChange={event => setVehicle(event.target.value)}>{Object.entries(vehicles).map(([key, name]) => <option key={key} value={key}>{name}</option>)}</select></label>}
    {service.kind === "TOUR" && <label>Alimentos<select aria-label="Alimentos" value={meal ? "yes" : "no"} onChange={event => setMeal(event.target.value === "yes")}><option value="no">Sin alimentos adicionales</option><option value="yes">Con comida (+$200 MXN por persona)</option></select></label>}
  </div><p className="quote-help">{loading ? "Consultando tarifa…" : available ? "Tarifa automática: " + formatMoney(unitAmountCents) + " MXN por " + (service.kind === "TOUR4X4" ? "vehículo" : "persona") + ". Total: " + formatMoney(unitAmountCents * quantity) + " MXN." : "La tarifa no está disponible para esta selección."}</p>
    <button type="button" className="button button-outline" disabled={!available || loading} onClick={() => onAdd({ productId: service.productId, kind: service.kind, name: data.name, departure: city, quantity, meal: service.kind === "BUNDLE" || (service.kind === "TOUR" && meal), vehicle: service.kind === "TOUR4X4" ? vehicle : null, estimatedCents: unitAmountCents * quantity, date: "" })}>Agregar recorrido a cotización</button>
  </section>;
}
