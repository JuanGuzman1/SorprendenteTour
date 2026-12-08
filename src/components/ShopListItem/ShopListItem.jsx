import React from "react";
import CloseIcon from "@mui/icons-material/Close";
import { useCartContext } from "../../context/CartContext";
import { childRateDescription, formatMoney } from "../../utils/guestCheckout";

export default function ShopListItem({ item, index, readOnly = false }) {
  const { setCart } = useCartContext();
  const vehicle = item.kind === "TOUR4X4" || Boolean(item.numUnits);
  const quantity = item.quantity || item.numPeople || item.numUnits;
  const cents = item.lineTotalCents ?? Math.round(item.price * 100);
  const childRates = childRateDescription(item);
  return (
    <article className="checkout-line-item">
      <div className="checkout-item-details">
        <h3>{item.name}</h3>
        <p>{quantity} {vehicle ? (quantity === 1 ? "vehículo" : "vehículos") : "personas"}</p>
        {item.travelNote ? <p>{item.travelNote}</p> : item.departure && <p>Salida desde {item.departure === "xilitla" ? "Xilitla" : "Ciudad Valles"}</p>}
        {childRates && <p>{childRates}</p>}
        {item.vehicleLabel && <p>{item.vehicleLabel}</p>}
        {!vehicle && <p>{item.meal || item.breakfast === "si" ? "Alimentos incluidos en la opción elegida" : "Sin alimentos adicionales"}</p>}
      </div>
      <p className="checkout-item-price">{formatMoney(cents)}<span>MXN</span></p>
      {!readOnly && <button className="remove-item" type="button" aria-label={"Quitar " + item.name + " del carrito"} onClick={() => setCart(previous => previous.filter((_, itemIndex) => itemIndex !== index))}><CloseIcon /></button>}
    </article>
  );
}
