import React from "react";
import { Link } from "react-router-dom";
import { cities, tours, routes4x4 } from "../../data/catalog";
import ExperienceCard from "./ExperienceCard";
import { BookingSteps, WhatsAppLink } from "../booking/BookingIntro";
export default function TourCatalog({
  place,
  offroad = false
}) {
  const city = cities[place];
  const items = offroad ? routes4x4 : tours;
  return <div className="catalog-page">
    <header className={`page-hero ${offroad ? "page-hero-offroad" : ""}`}>
      <div className="content-width">
        <p className="eyebrow">{offroad ? "Una forma diferente de explorar" : "Cascadas, ríos y cultura"}</p>
        <h1>{offroad ? "Tours en RZR y cuatrimoto en Xilitla" : city ? `Tours desde ${city}` : "Tours en la Huasteca Potosina"}</h1>
        <p>{offroad ? "Elige tu ruta por la sierra. Consulta el vehículo, las plazas y las condiciones del recorrido con nuestro equipo." : `Encuentra tu próxima aventura con guías locales. ${city ? `Consulta la recogida en tu hospedaje de ${city} y confirma el punto de encuentro y el horario para tu fecha.` : "Elige salida desde Xilitla o Ciudad Valles y consulta disponibilidad para tu fecha."}`}</p>
      </div>
    </header>
    <section className="content-width section-space">
      {!offroad && <nav className="city-links" aria-label="Ciudad de salida">
        <Link className={!city ? "active" : ""} to="/tours">Todos los tours</Link>
        {Object.entries(cities).map(([slug, name]) => <Link className={place === slug ? "active" : ""} key={slug} to={`/tours/${slug}`}>
          Desde
          {" "}{name}
        </Link>)}
      </nav>}
      <h2>{offroad ? "Encuentra tu ruta 4x4" : "Elige el destino de tu recorrido"}</h2>
      <p className="section-description">{offroad ? "Las tarifas se cotizan por unidad. Los accesos y actividades dependen de la ruta y las condiciones del día." : "Los horarios, accesos y actividades se confirman al cotizar. Las actividades opcionales pueden tener costo adicional."}</p>
      <div className="experience-grid">{items.map(item => <ExperienceCard key={item.slug} experience={item} city={place === "ciudad-valles" && item.vallesTransfer ? "Traslado desde Ciudad Valles por cotizar" : offroad ? "Salida desde Xilitla" : city ? `Salida desde ${city}` : "Xilitla y Ciudad Valles"} vehicle={offroad} to={offroad ? `/tours4x4/${item.slug}` : `/tours/${place || "ciudad-valles"}/${item.slug}`} />)}</div>
      <div className="catalog-help">
        <h2>Te ayudamos a elegir</h2>
        <p>Cuéntanos cuándo viajas, con quién vienes y qué te gustaría conocer.</p>
        <WhatsAppLink placement="catalogo" />
      </div>
      {!offroad && <Link className="text-link" to="/guias">Consulta nuestras guías para planear tu viaje →</Link>}
    </section>
    <BookingSteps />
  </div>;
}
