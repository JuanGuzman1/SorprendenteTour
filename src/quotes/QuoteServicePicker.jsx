import React, { useEffect, useState } from "react";
import { API, graphqlOperation } from "../utils/apiClient";
import { getBundle, getTour, getTour4x4 } from "../graphql/queries";
import { quoteServices, vehicles } from "./services";
import { formatMoney } from "../utils/guestCheckout";
import { grutaDeXilo, priceGrutaDeXilo } from "../data/grutaDeXilo";
import { travesiaDelCafe, priceTravesiaDelCafe } from "../data/travesiaDelCafe";
import { adventureTours, priceAdventureTour } from "../data/adventureTours";
import PublishedTourChildren, { clampChildCounts } from "../components/booking/PublishedTourChildren";

const publishedRates = {
  [grutaDeXilo.id]: { tour: grutaDeXilo, price: priceGrutaDeXilo },
  [travesiaDelCafe.id]: { tour: travesiaDelCafe, price: priceTravesiaDelCafe },
  ...Object.fromEntries(adventureTours.map(tour => [tour.id, { tour, price: priceAdventureTour }])),
};

export default function QuoteServicePicker({ onAdd }) {
  const [selected, setSelected] = useState(0), [departure, setDeparture] = useState("xilitla"), [quantity, setQuantity] = useState(2), [meal, setMeal] = useState(false), [vehicle, setVehicle] = useState("quad");
  const [data, setData] = useState(null), [loading, setLoading] = useState(true);
  const [counts, setCounts] = useState({});
  const service = quoteServices[selected];
  const published = publishedRates[service.productId];
  useEffect(() => {
    if (published) { setData(null); setLoading(false); return; }
    let active = true; setLoading(true); setData(null);
    const field = service.kind === "TOUR" ? "getTour" : service.kind === "BUNDLE" ? "getBundle" : "getTour4x4";
    API.graphql(graphqlOperation({ getTour, getBundle, getTour4x4 }[field], { id: service.productId })).then(result => { if (active) setData(result.data[field]); }).catch(() => {}).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [service, published]);
  const city = service.kind === "TOUR4X4" ? "xilitla" : departure;
  const suffix = city === "xilitla" ? "Xilitla" : "Valles";
  const field = service.kind === "TOUR4X4" ? vehicle : service.kind === "BUNDLE" ? "p" + Math.min(quantity, 5) + "p" + suffix : "ppp" + suffix;
  const unitAmountCents = published?.tour.adultCents ?? Math.round((Number(data?.[field]) + (service.kind === "TOUR" && meal ? 200 : 0)) * 100);
  const minQuantity = published?.tour.minGroup ?? (service.kind === "TOUR4X4" ? 1 : 2);
  const maxQuantity = published?.tour.maxGroup ?? 12;
  const available = Number.isFinite(unitAmountCents) && unitAmountCents > 0 &&
    Number.isInteger(quantity) && quantity >= minQuantity && quantity <= maxQuantity;
  const publishedItem = published && available ? published.price({ kind: "TOUR", productId: service.productId, quantity, departure: city, meal: Boolean(published.tour.meal), ...counts }) : null;
  const estimatedCents = publishedItem?.lineTotalCents ?? unitAmountCents * quantity;
  function updateQuantity(value) {
    setQuantity(value);
    if (published) setCounts(clampChildCounts(published.tour, value, counts));
  }
  function selectService(index) {
    setSelected(index);
    setQuantity(publishedRates[quoteServices[index].productId]?.tour.minGroup ?? 2);
    setCounts({});
  }
  function add() {
    if (publishedItem) {
      onAdd({ ...publishedItem, estimatedCents, date: "" });
      return;
    }
    onAdd({ productId: service.productId, kind: service.kind, name: data.name, departure: city, quantity, meal: service.kind === "BUNDLE" || (service.kind === "TOUR" && meal), vehicle: service.kind === "TOUR4X4" ? vehicle : null, estimatedCents, date: "" });
  }
  return <section aria-label="Agregar recorrido a la cotización"><h2>Servicios y tarifas</h2><div className="quote-service-picker">
    <label>Tour o paquete<select aria-label="Tour o paquete" value={selected} onChange={event => selectService(Number(event.target.value))}>{quoteServices.map((service, index) => <option key={service.productId} value={index}>{service.name}</option>)}</select></label>
    <label>Ciudad de salida<select aria-label="Ciudad de salida" value={city} disabled={service.kind === "TOUR4X4"} onChange={event => setDeparture(event.target.value)}><option value="xilitla">Xilitla</option><option value="ciudad-valles">Ciudad Valles</option></select></label>
    <label>{service.kind === "TOUR4X4" ? "Unidades" : "Personas"}<input type="number" min={minQuantity} max={maxQuantity} value={quantity} onChange={event => updateQuantity(Number(event.target.value))} /></label>
    {published && <PublishedTourChildren tour={published.tour} quantity={quantity} counts={counts} setCounts={setCounts} fieldPrefix="admin-tour" />}
    {service.kind === "TOUR4X4" && <label>Vehículo<select aria-label="Vehículo" value={vehicle} onChange={event => setVehicle(event.target.value)}>{Object.entries(vehicles).map(([key, name]) => <option key={key} value={key}>{name}</option>)}</select></label>}
    {service.kind === "TOUR" && !published && <label>Alimentos<select aria-label="Alimentos" value={meal ? "yes" : "no"} onChange={event => setMeal(event.target.value === "yes")}><option value="no">Sin alimentos adicionales</option><option value="yes">Con comida (+$200 MXN por persona)</option></select></label>}
  </div><p className="quote-help">{loading ? "Consultando tarifa…" : publishedItem ? `Total: ${formatMoney(estimatedCents)} MXN. ${publishedItem.travelNote}` : available ? "Tarifa automática: " + formatMoney(unitAmountCents) + " MXN por " + (service.kind === "TOUR4X4" ? "vehículo" : "persona") + ". Total: " + formatMoney(estimatedCents) + " MXN." : "La tarifa no está disponible para esta selección."}</p>
    <button type="button" className="button button-outline" disabled={!available || loading} onClick={add}>Agregar recorrido a cotización</button>
  </section>;
}
