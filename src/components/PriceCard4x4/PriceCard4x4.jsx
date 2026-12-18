import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { NumbersOption } from "../../utils/hooks";
import { formatMoney } from "../../utils/guestCheckout";
import { useCartContext, newCartItemId } from "../../context/CartContext";
import { WhatsAppLink } from "../booking/BookingIntro";
import QuoteRequest from "../../quotes/QuoteRequest";
import "./PriceCard4x4.scss";

const vehicles = [
  { id: "u2p", name: "Unidad para 2 personas", capacity: "UTV, RZR o CAN-AM", image: "unidad-2-personas" },
  { id: "ranger570", name: "Ranger 570", capacity: "4 personas", image: "ranger-570" },
  { id: "maverickX3", name: "Maverick X3", capacity: "2 a 4 personas", image: "maverick-x3" },
  { id: "polarisProS", name: "Polaris Pro S", capacity: "4 personas", image: "polaris-pro-s" },
  { id: "defender", name: "Defender", capacity: "2 a 6 personas", image: "defender" },
];

export default function PriceCard4x4({ tour }) {
  const [selectedId, setSelectedId] = useState(vehicles[0].id);
  const [numUnits, setNumUnits] = useState(1);
  const { setCart } = useCartContext();
  const navigate = useNavigate();
  const vehicle = vehicles.find(option => option.id === selectedId);
  const basePrice = Number(tour?.[vehicle.id]);
  const available = Number.isFinite(basePrice) && basePrice > 0;
  const totalCents = available ? Math.round(basePrice * 100) * numUnits : 0;
  const item = {
    productId: tour?.id, kind: "TOUR4X4", departure: "xilitla", quantity: numUnits,
    vehicle: vehicle.id, meal: false, name: tour?.name,
  };

  function add() {
    if (!available) return;
    setCart(previous => [...previous, { ...item, cartItemId: newCartItemId(), price: totalCents / 100 }]);
    navigate("/checkout");
  }

  return <aside className="price-card" aria-label="Cotizador de vehículos">
    <div className="price-card-inner">
      <h2>Cotiza tu ruta 4x4</h2>
      <fieldset className="vehicle-options" aria-describedby="vehicle-photo-note">
        <legend>Vehículo</legend>
        <p id="vehicle-photo-note">Fotos de referencia</p>
        {vehicles.map(option => <label className="vehicle-option" key={option.id}>
          <img src={`/assets/images/tours4x4/vehiculos/${option.image}.webp`} alt="" width="80" height="60" loading="lazy" decoding="async" />
          <span><strong>{option.name}</strong><small>{option.capacity}</small></span>
          <input type="radio" name="booking-vehicle" value={option.id} checked={selectedId === option.id} onChange={() => setSelectedId(option.id)} />
        </label>)}
      </fieldset>
      <label htmlFor="booking-units">Número de unidades</label>
      <select id="booking-units" value={numUnits} onChange={event => setNumUnits(Number(event.target.value))}>
        {NumbersOption().slice(1).map(number => <option key={number} value={number}>{number}</option>)}
      </select>
      {available ? <>
        <p className="price-total" aria-live="polite">{formatMoney(totalCents)}</p>
        <p>Total en MXN para {numUnits} {numUnits === 1 ? "vehículo" : "vehículos"}.</p>
        <p>Confirma plazas, fecha y disponibilidad antes de pagar.</p>
        <button type="button" className="button button-primary" onClick={add}>Agregar al carrito</button>
        <QuoteRequest key={`${tour.id}-${vehicle.id}-${numUnits}`} item={item} totalCents={totalCents} />
      </> : <>
        <p className="mt-4">Consulta la tarifa y las plazas disponibles para este vehículo.</p>
        <WhatsAppLink vehicleSelection={{ name: vehicle.name, quantity: numUnits }} placement="cotizador-4x4">
          Consultar tarifa por WhatsApp
        </WhatsAppLink>
      </>}
    </div>
  </aside>;
}
