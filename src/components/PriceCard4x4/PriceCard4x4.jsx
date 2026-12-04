import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { NumbersOption, VehicleOption } from "../../utils/hooks";
import { useCartContext, newCartItemId } from "../../context/CartContext";
import { WhatsAppLink } from "../booking/BookingIntro";
import QuoteRequest from "../../quotes/QuoteRequest";
export default function PriceCard4x4({
  tour
}) {
  const [unit, setUnit] = useState(1);
  const [numUnits, setNumUnits] = useState(1);
  const navigate = useNavigate();
  const {
    setCart
  } = useCartContext();
  const keys = ["quad", "u2p", "rzr900", "maverickX3", "defender"];
  const basePrice = Number(tour?.[keys[unit - 1]]);
  const available = Boolean(tour) && Number.isFinite(basePrice) && basePrice > 0;
  const price = available ? basePrice * numUnits : 0;
  const add = () => {
    if (!available) return;
    setCart(previous => [...previous, {
      cartItemId: newCartItemId(),
      productId: tour.id,
      kind: "TOUR4X4",
      departure: "xilitla",
      quantity: numUnits,
      vehicle: keys[unit - 1],
      meal: false,
      name: tour.name,
      price,
      unit,
      numUnits
    }]);
    navigate("/checkout");
  };
  return <aside className="price-card" aria-label="Cotizador de vehículos">
    <div className="price-card-inner">
      <h2>Cotiza tu ruta 4x4</h2>
      <label htmlFor="booking-vehicle">Vehículo</label>
      <select id="booking-vehicle" value={unit} onChange={event => setUnit(Number(event.target.value))}>{VehicleOption.map(vehicle => <option key={vehicle.id} value={vehicle.id}>{vehicle.name}</option>)}</select>
      <label htmlFor="booking-units">Número de unidades</label>
      <select id="booking-units" value={numUnits} onChange={event => setNumUnits(Number(event.target.value))}>{NumbersOption().filter(number => number >= 1).map(number => <option key={number} value={number}>{number}</option>)}</select>
      {available ? <>
        <p className="price-total" aria-live="polite">
          {new Intl.NumberFormat("es-MX", {
            style: "currency",
            currency: "MXN"
          }).format(price)}
        </p>
        <p>
          Total en MXN para
          {" "}{numUnits}{" "}{' '}{" "}{numUnits === 1 ? "vehículo" : "vehículos"}
          .
        </p>
        <p>Confirma plazas, fecha y disponibilidad antes de pagar.</p>
        <button type="button" className="button button-primary" onClick={add}>Agregar al carrito</button>
        <QuoteRequest key={tour.id + "-" + unit + "-" + numUnits} item={{ productId: tour.id, kind: "TOUR4X4", departure: "xilitla", quantity: numUnits, vehicle: keys[unit - 1], meal: false, name: tour.name }} totalCents={Math.round(price * 100)} />
      </> : <>
        <p className="mt-4">Consulta la tarifa y las plazas disponibles para este vehículo.</p>
        <WhatsAppLink placement="cotizador-4x4" />
      </>}
    </div>
  </aside>;
}
