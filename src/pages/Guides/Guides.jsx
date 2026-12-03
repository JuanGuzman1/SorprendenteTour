import React from "react";
import { Link, useParams } from "react-router-dom";
import { guides } from "../../data/guides";
import { WhatsAppLink } from "../../components/booking/BookingIntro";
import NotFound from "../NotFound/NotFound";
export default function Guides() {
  const {
    slug
  } = useParams();
  const guide = guides.find(item => item.slug === slug);
  if (slug && !guide) return <NotFound />;
  if (guide) return <div>
    <header className="page-hero">
      <div className="content-width">
        <p className="eyebrow">Guías para tu viaje</p>
        <h1>{guide.title}</h1>
        <p>{guide.description}</p>
      </div>
    </header>
    <article className="content-width guide-article section-space">
      <time dateTime="2026-12-01">Revisado el 1 de diciembre de 2026</time>
      {guide.sections.map(section => <section key={section.heading}>
        <h2>{section.heading}</h2>
        <p>{section.text}</p>
      </section>)}
      <h2>Ubica las ciudades de salida</h2>
      <p><a href="https://www.google.com/maps/dir/Xilitla,+San+Luis+Potosi/Ciudad+Valles,+San+Luis+Potosi" target="_blank" rel="noopener noreferrer">Ver Xilitla y Ciudad Valles en el mapa ↗</a></p>
      <h2>Recorridos para armar tu plan</h2>
      <ul>{guide.links.map(([to, label]) => <li key={to}><Link to={to}>{label}</Link></li>)}</ul>
      <div className="catalog-help">
        <h2>Hagamos un plan para tu viaje</h2>
        <p>Comparte tu fecha, ciudad de salida y número de viajeros. Te ayudamos a confirmar las opciones disponibles.</p>
        <WhatsAppLink placement={"guia-" + guide.slug} />
      </div>
      <Link className="text-link" to="/guias">← Ver todas las guías</Link>
    </article>
  </div>;
  return <div>
    <header className="page-hero">
      <div className="content-width">
        <p className="eyebrow">Inspírate y organiza tu visita</p>
        <h1>Guías de viaje a la Huasteca Potosina</h1>
        <p>Ideas y consejos para elegir tus recorridos, tu hospedaje y tu próxima aventura.</p>
      </div>
    </header>
    <section className="content-width section-space guide-grid">
      {guides.map(guide => <article className="experience-card" key={guide.slug}>
        <img src={guide.image} width="640" height="440" alt={guide.title} loading="lazy" />
        <div className="experience-body">
          <h2><Link to={"/guias/" + guide.slug}>{guide.title}</Link></h2>
          <p>{guide.description}</p>
          <Link className="text-link" to={"/guias/" + guide.slug}>Leer guía →</Link>
        </div>
      </article>)}
    </section>
  </div>;
}
