import React from "react";
export default function QuoteFields({ contact, setContact, details, setDetails, admin = false, vehicle = false, lodging = false, quantity, minAge, childMaxAge, childQuantity }) {
  const hasChildRate = Number.isInteger(childMaxAge);
  const field = (name, label, type = "text", options = {}) => <label className={options.wide ? "quote-wide" : ""} key={name}>{label}<input name={name} type={type} value={details[name]} onChange={event => setDetails({ ...details, [name]: event.target.value })} {...options} /></label>;
  const area = (name, label) => <label className="quote-wide" key={name}>{label}<textarea rows={3} maxLength={2000} value={details[name]} onChange={event => setDetails({ ...details, [name]: event.target.value })} /></label>;
  return <>
    <div className="quote-fields">
      <label>Nombre completo<input name="name" autoComplete="name" required maxLength={100} value={contact.name} onChange={event => setContact({ ...contact, name: event.target.value })} /></label>
      <label>Correo electrónico<input name="email" type="email" autoComplete="email" required maxLength={254} value={contact.email} onChange={event => setContact({ ...contact, email: event.target.value })} /></label>
      <label>WhatsApp o celular<input name="phone" type="tel" autoComplete="tel" required maxLength={24} placeholder="444 123 4567" value={contact.phone} onChange={event => setContact({ ...contact, phone: event.target.value })} /></label>
      {field("startDate", "Fecha de inicio", "date", { required: true })}
      {field("endDate", "Fecha de regreso (si es distinta)", "date", { min: details.startDate })}
      {(admin || vehicle) && field("adults", "Número de adultos", "number", { required: true, min: 1, max: 100 })}
      {field("childrenAgesText", "Edades de menores (opcional)", "text", { placeholder: hasChildRate ? `Ejemplo: ${minAge ?? 2}, 12` : "Ejemplo: 7, 12", maxLength: 100 })}
      {!admin && !vehicle && <p className="quote-help">Grupo de {quantity} personas. {hasChildRate
        ? `Indica las edades de los menores. Deben coincidir con la selección de ${childQuantity} de ${minAge ?? 0} a ${childMaxAge} años.`
        : "Si viajan menores, indica sus edades. Las demás personas se cuentan como adultos."}</p>}
      {field("pickup", "Hotel o punto de salida", "text", { required: true, maxLength: 300 })}
      {(admin || lodging) && field("hotel", "Hospedaje incluido o preferido (opcional)", "text", { maxLength: 300 })}
      {(admin || lodging) && field("rooms", "Habitaciones, tipo y noches (si aplica)", "text", { maxLength: 200, placeholder: "Por confirmar si aún no lo sabes" })}
      {admin && <>{field("pickupTime", "Hora de salida", "text", { maxLength: 80 })}{field("returnPlace", "Lugar de regreso", "text", { maxLength: 300 })}{field("returnTime", "Hora estimada de regreso", "text", { maxLength: 80 })}{field("paymentMethod", "Formas de pago", "text", { maxLength: 300 })}{field("paymentDeadline", "Fecha límite para liquidar", "date")}{field("deposit", "Anticipo en MXN (opcional)", "number", { min: 0, step: "0.01" })}{area("included", "Servicios y actividades incluidos (opcional)")}{area("excluded", "Por cuenta del viajero (opcional)")}{area("cancellations", "Cambios y cancelaciones")}</>}
      {area("notes", "Observaciones o necesidades del viaje (opcional)")}
    </div>
  </>;
}
