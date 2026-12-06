import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { newCartItemId, useCartContext } from "../../context/CartContext";
import QuoteRequest from "../../quotes/QuoteRequest";
import { formatMoney } from "../../utils/guestCheckout";
import "./PublishedTour.scss";

export default function PublishedTourPriceCard({ tour, priceTour, departure, fieldPrefix, children }) {
  const [quantity, setQuantity] = useState(tour.minGroup);
  const [childQuantity, setChildQuantity] = useState(0);
  const { setCart } = useCartContext();
  const navigate = useNavigate();
  const item = priceTour({ kind: "TOUR", departure, quantity, childQuantity, meal: false });

  function updateQuantity(value) {
    setQuantity(value);
    setChildQuantity(Math.min(childQuantity, value - tour.minStandard));
  }

  function addToCart() {
    setCart(previous => [...previous, { ...item, cartItemId: newCartItemId(), price: item.lineTotalCents / 100 }]);
    navigate("/checkout");
  }

  const childRate = tour.childCents ? `${formatMoney(tour.childCents)} MXN de ${tour.childUnit}` : `De ${tour.childUnit} sin costo`;
  return <aside className="price-card published-tour-price" aria-label={`Cotizador de ${tour.name}`}>
    <div className="price-card-inner">
      <h2>Calcula tu recorrido</h2>
      <p className="price-total" aria-live="polite">{formatMoney(item.lineTotalCents)} MXN</p>
      <p>Tour compartido para {quantity} personas</p>
      <p>{formatMoney(tour.adultCents)} MXN por persona de {tour.standardUnit}. {childRate}.</p>
      <label htmlFor={`${fieldPrefix}-travelers`}>Número total de personas</label>
      <select id={`${fieldPrefix}-travelers`} value={quantity} onChange={event => updateQuantity(Number(event.target.value))}>
        {Array.from({ length: tour.maxGroup - tour.minGroup + 1 }, (_, index) => tour.minGroup + index).map(number => <option key={number}>{number}</option>)}
      </select>
      <label htmlFor={`${fieldPrefix}-children`}>Niñas y niños de {tour.childUnit}</label>
      <select id={`${fieldPrefix}-children`} value={childQuantity} onChange={event => setChildQuantity(Number(event.target.value))}>
        {Array.from({ length: quantity - tour.minStandard + 1 }, (_, index) => <option key={index}>{index}</option>)}
      </select>
      <p>{item.travelNote}</p>
      <p>Confirma disponibilidad y edades con el equipo antes de pagar.</p>
      <button type="button" onClick={addToCart} className="button button-primary">Agregar al carrito</button>
      <QuoteRequest key={`${departure}-${quantity}-${childQuantity}`} item={item} totalCents={item.lineTotalCents} />
      {children}
    </div>
  </aside>;
}
