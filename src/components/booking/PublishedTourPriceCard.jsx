import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { newCartItemId, useCartContext } from "../../context/CartContext";
import QuoteRequest from "../../quotes/QuoteRequest";
import { formatMoney } from "../../utils/guestCheckout";
import PublishedTourChildren, { childBands, clampChildCounts } from "./PublishedTourChildren";
import "./PublishedTour.scss";

export default function PublishedTourPriceCard({ tour, priceTour, departure, fieldPrefix, children }) {
  const [quantity, setQuantity] = useState(tour.minGroup);
  const [counts, setCounts] = useState({});
  const { setCart } = useCartContext();
  const navigate = useNavigate();
  const item = priceTour({ kind: "TOUR", productId: tour.id, departure, quantity, meal: Boolean(tour.meal), ...counts });

  function updateQuantity(value) {
    setQuantity(value);
    setCounts(clampChildCounts(tour, value, counts));
  }

  function addToCart() {
    setCart(previous => [...previous, { ...item, cartItemId: newCartItemId(), price: item.lineTotalCents / 100 }]);
    navigate("/checkout");
  }

  const priceNotes = childBands(tour).map(({ cents, unit }) => cents ? `${formatMoney(cents)} MXN de ${unit}.` : `De ${unit} sin costo.`);
  return <aside className="price-card published-tour-price" aria-label={`Cotizador de ${tour.name}`}>
    <div className="price-card-inner">
      <h2>Calcula tu recorrido</h2>
      <p className="price-total" aria-live="polite">{formatMoney(item.lineTotalCents)} MXN</p>
      <p>Tour compartido para {quantity} personas</p>
      <p>{formatMoney(tour.adultCents)} MXN por persona de {tour.standardUnit}. {priceNotes.join(" ")}</p>
      <label htmlFor={`${fieldPrefix}-travelers`}>Número total de personas</label>
      <select id={`${fieldPrefix}-travelers`} value={quantity} onChange={event => updateQuantity(Number(event.target.value))}>
        {Array.from({ length: tour.maxGroup - tour.minGroup + 1 }, (_, index) => tour.minGroup + index).map(number => <option key={number}>{number}</option>)}
      </select>
      <PublishedTourChildren tour={tour} quantity={quantity} counts={counts} setCounts={setCounts} fieldPrefix={fieldPrefix} />
      <p>{item.travelNote}</p>
      <p>Confirma disponibilidad y edades con el equipo antes de pagar.</p>
      <button type="button" onClick={addToCart} className="button button-primary">Agregar al carrito</button>
      <QuoteRequest key={`${departure}-${quantity}-${item.childQuantity}-${item.freeChildQuantity}`} item={item} totalCents={item.lineTotalCents} />
      {children}
    </div>
  </aside>;
}
