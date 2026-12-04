import React, { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { NumbersOption } from "../../utils/hooks";
import { useCartContext, newCartItemId } from "../../context/CartContext";
import { WhatsAppLink } from "../booking/BookingIntro";
import QuoteRequest from "../../quotes/QuoteRequest";
export default function PriceCard({
  tour,
  bundle,
  isBundle = false
}) {
  const [meals, setMeals] = useState("no");
  const [numPeople, setNumPeople] = useState(2);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const {
    setCart
  } = useCartContext();
  const item = tour || bundle;
  const basePrice = Number(tour ? tour.price : bundle?.["p" + Math.min(numPeople, 5) + "price"]);
  const available = Boolean(item) && Number.isFinite(basePrice) && basePrice > 0;
  const total = available ? (basePrice + (tour && meals === "si" ? 200 : 0)) * numPeople : 0;
  const money = value => new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN"
  }).format(value);
  const add = () => {
    if (!available) return;
    setCart(previous => [...previous, {
      cartItemId: newCartItemId(),
      productId: item.id,
      kind: tour ? "TOUR" : "BUNDLE",
      departure: item.departure || (pathname.includes("/ciudad-valles") ? "ciudad-valles" : "xilitla"),
      quantity: numPeople,
      meal: Boolean(bundle) || meals === "si",
      name: item.name,
      price: total,
      breakfast: bundle ? "si" : meals,
      numPeople
    }]);
    navigate("/checkout");
  };
  return <aside className="price-card" aria-label="Cotizador del recorrido">
    <div className="price-card-inner">
      <h2>
        Calcula tu
        {" "}{isBundle || bundle ? "paquete" : "recorrido"}
      </h2>
      {available ? <>
        <p className="price-total" aria-live="polite">{money(total)}</p>
        <p>
          Total en MXN para
          {" "}{numPeople}{" "}{' '}{" "}
          personas
        </p>
        <p>
          Tarifa base:
          {" "}{money(basePrice)}{" "}{' '}{" "}
          por persona
        </p>
        <label htmlFor="booking-people">Número de personas</label>
        <select id="booking-people" value={numPeople} onChange={event => setNumPeople(Number(event.target.value))}>{NumbersOption().filter(number => number >= 2).map(number => <option key={number} value={number}>{number}</option>)}</select>
        {tour && <>
          <label htmlFor="booking-meals">Agregar comida (+$200 MXN por persona)</label>
          <select id="booking-meals" value={meals} onChange={event => setMeals(event.target.value)}>
            <option value="no">Sin agregar comida</option>
            <option value="si">Con comida</option>
          </select>
        </>}
        <p className="mt-4">Confirma fecha, disponibilidad e inclusiones con el equipo antes de pagar.</p>
        <button type="button" onClick={add} className="button button-primary">Agregar al carrito</button>
        <QuoteRequest key={item.id + "-" + numPeople + "-" + meals} item={{ productId: item.id, kind: tour ? "TOUR" : "BUNDLE", departure: item.departure || (pathname.includes("/ciudad-valles") ? "ciudad-valles" : "xilitla"), quantity: numPeople, meal: Boolean(bundle) || meals === "si", name: item.name }} totalCents={Math.round(total * 100)} />
      </> : <>
        <p className="mt-4">Consulta la tarifa y disponibilidad para tu fecha con nuestro equipo.</p>
        <WhatsAppLink placement="cotizador" />
      </>}
    </div>
  </aside>;
}
