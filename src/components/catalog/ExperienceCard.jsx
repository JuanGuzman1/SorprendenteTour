import React from "react";
import { Link } from "react-router-dom";
import { formatMoney } from "../../utils/guestCheckout";
export default function ExperienceCard({
  experience,
  to,
  city,
  vehicle = false
}) {
  return <article className="experience-card">
    <Link to={to} className="experience-image" tabIndex={-1} aria-hidden="true"><img src={experience.image} alt={experience.destination} width="640" height="440" loading="lazy" decoding="async" /></Link>
    <div className="experience-body">
      <p className="eyebrow">{city || "Xilitla o Ciudad Valles"}</p>
      <h3><Link to={to}>{experience.destination}</Link></h3>
      <p className="experience-name">{experience.name}</p>
      <p>{experience.activity}</p>
      <p className="experience-duration">{experience.duration}</p>
      <p className="experience-price">
        {experience.priceFromCents ? `${formatMoney(experience.priceFromCents)} MXN por persona` : `Cotiza ${vehicle ? "por vehículo" : "por persona"}`}
      </p>
      <Link className="text-link" to={to}>
        Ver recorrido
        <span aria-hidden="true">→</span>
      </Link>
    </div>
  </article>;
}
