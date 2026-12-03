import React from "react";
import { Link } from "react-router-dom";
import { BookingSteps } from "../../components/booking/BookingIntro";
export default function Bundles() {
  return <div>
    <header className="page-hero">
      <div className="content-width">
        <p className="eyebrow">Hospedaje + experiencias</p>
        <h1>Paquetes con hotel en la Huasteca Potosina</h1>
        <p>Combina tus recorridos con hospedaje desde Xilitla o Ciudad Valles. Encuentra opciones de 1 tour y 2 noches hasta 6 tours y 7 noches.</p>
      </div>
    </header>
    <section className="content-width section-space">
      <h2>Elige tu ciudad de salida</h2>
      <p className="section-description">La cotización depende de tus fechas, el hotel, la ocupación y los recorridos elegidos. Confirma las inclusiones y los extras antes de reservar.</p>
      <div className="bundle-grid">
        {[["xilitla", "Xilitla", "/assets/images/header/xilitla.jpeg"], ["ciudad-valles", "Ciudad Valles", "/assets/images/homepage/ciudadvalles.jpeg"]].map(([slug, city, image]) => <article className="experience-card" key={slug}>
          <img src={image} alt={"Paisajes de " + city} width="640" height="400" loading="lazy" />
          <div className="experience-body">
            <p className="eyebrow">Tours y noches de hotel</p>
            <h3>
              Paquetes desde
              {" "}{city}
            </h3>
            <p>Consulta hotel, habitación, alimentos, traslados a recorridos y actividades incluidas.</p>
            <p className="experience-price">Precio por persona según ocupación</p>
            <Link className="button button-primary" to={"/paquetes/" + slug}>
              Ver opciones de
              {" "}{city}
            </Link>
            <Link className="text-link" to={"/galeria/hoteles/" + slug}>Conocer opciones de hotel →</Link>
          </div>
        </article>)}
      </div>
    </section>
    <BookingSteps />
  </div>;
}
