import React from "react";
import { Link, useLocation } from "react-router-dom";
import { getExperience } from "../../data/catalog";
import { trackWhatsApp, whatsappUrl } from "../../utils/analytics";
export function WhatsAppLink({
  experience,
  vehicleSelection,
  children = "Consultar disponibilidad",
  className = "button button-primary",
  placement = "ficha"
}) {
  const {
    pathname
  } = useLocation();
  const current = experience || getExperience(pathname);
  return <a className={className} href={whatsappUrl(current, vehicleSelection)} target="_blank" rel="noopener noreferrer" onClick={() => trackWhatsApp(current?.slug, placement)}>{children}</a>;
}
export function BookingIntro() {
  const {
    pathname
  } = useLocation();
  const experience = getExperience(pathname);
  if (!experience) return null;
  return <section className="booking-intro content-width" aria-label="Datos del recorrido y disponibilidad">
    <div>
      <p className="eyebrow">
        {experience.city === "Ciudad Valles" && experience.vallesTransfer ? "Desde Ciudad Valles · traslado por cotizar" : `Salida desde ${experience.city}`}
      </p>
      <h2>{experience.destination}</h2>
      <p>
        {experience.duration}{" "}{' '}{" "}
        · Cotización
        {" "}{' '}{" "}{experience.unit}
      </p>
      {experience.type === "4x4" && <p>Elige entre los vehículos todoterreno disponibles. Confirma plazas, requisitos de conducción y condiciones para menores antes de reservar.</p>}{" "}{experience.type === "paquete" && <p>Elige noches, recorridos y hotel. La tarifa depende de la fecha, la ocupación y el hospedaje disponible.</p>}
    </div>
    <WhatsAppLink experience={experience} />
  </section>;
}
export function BookingSteps() {
  return <section className="booking-steps content-width">
    <p className="eyebrow">Planea tu visita</p>
    <h2>¿Cómo reservar tu aventura?</h2>
    <ol>
      <li>
        <strong>Cuéntanos tu plan</strong>
        <span>Envía la fecha, la ciudad de salida y el número de viajeros.</span>
      </li>
      <li>
        <strong>Recibe tu cotización</strong>
        <span>Confirmamos disponibilidad, itinerario, inclusiones y total.</span>
      </li>
      <li>
        <strong>Confirma tu reserva</strong>
        <span>Acuerda el anticipo y el método de pago con nuestro equipo.</span>
      </li>
      <li>
        <strong>Prepara tu viaje</strong>
        <span>Recibe tu confirmación y las indicaciones del punto de encuentro.</span>
      </li>
    </ol>
    <p>
      Antes de pagar, confirma edades y condiciones físicas requeridas, extras, cambios por clima y
      <Link to="/terminos-y-condiciones">políticas de cambios y cancelación</Link>
      .
    </p>
  </section>;
}
