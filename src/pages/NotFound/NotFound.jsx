import React from "react";
import { Link } from "react-router-dom";
export default function NotFound() {
  return <section className="not-found content-width section-space">
    <p className="eyebrow">Error 404</p>
    <h1>No encontramos esta página</h1>
    <p>Continúa explorando nuestros recorridos o escríbenos para planear tu viaje.</p>
    <div className="button-row">
      <Link className="button button-primary" to="/tours">Ver tours</Link>
      <Link className="button button-outline" to="/">Volver al inicio</Link>
    </div>
  </section>;
}
