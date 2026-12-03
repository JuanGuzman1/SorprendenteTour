import React, { useState } from "react";
import useParallax from "../../utils/useParallax";
import Followers from "../../components/Followers/Followers";
import { Link } from "react-router-dom";
import "./Home.scss";
import { tours } from "../../data/catalog";
import ExperienceCard from "../../components/catalog/ExperienceCard";
import { BookingSteps, WhatsAppLink } from "../../components/booking/BookingIntro";
export default function Home() {
  const [showVideo, setShowVideo] = useState(false);
  const heroRef = useParallax({ speed: 0.2, maxOffset: 88 });
  const offroadRef = useParallax({ speed: 0.16, maxOffset: 72 });
  return <div className="home-page">
    <section className="home-hero" ref={heroRef}>
      <img className="hero-photo" src="/assets/images/optimized/tamul-1600.webp" srcSet="/assets/images/optimized/tamul-800.webp 800w, /assets/images/optimized/tamul-1600.webp 1600w" sizes="100vw" alt="Cascada de Tamul y las aguas turquesa de la Huasteca Potosina" width="1600" height="1067" fetchPriority="high" />
      <div className="hero-shade" />
      <div className="content-width hero-content">
        <p className="eyebrow">Naturaleza que sorprende · San Luis Potosí</p>
        <h1>Tours en la Huasteca Potosina con guías locales</h1>
        <p>Explora cascadas, ríos y comunidades con Sorprendente Tour. Elige tu recorrido y consulta las salidas desde Xilitla o Ciudad Valles según el tour.</p>
        <div className="button-row">
          <Link className="button button-light" to="/tours">Ver tours →</Link>
          <WhatsAppLink placement="portada">Consultar por WhatsApp</WhatsAppLink>
        </div>
        <div className="hero-origins">
          <span>¿Desde dónde sales?</span>
          <Link to="/tours/xilitla">Xilitla ↗</Link>
          <Link to="/tours/ciudad-valles">Ciudad Valles ↗</Link>
        </div>
      </div>
    </section>
    <section className="home-benefits content-width">
      <div>
        <span aria-hidden="true">01</span>
        <h2>Guías locales</h2>
        <p>Conoce la región con un equipo que comparte su amor por la Huasteca.</p>
      </div>
      <div>
        <span aria-hidden="true">02</span>
        <h2>Un viaje a tu medida</h2>
        <p>Elige recorridos por día, paquetes con hotel o una aventura en 4x4.</p>
      </div>
      <div>
        <span aria-hidden="true">03</span>
        <h2>Atención directa</h2>
        <p>Consulta las opciones, resuelve tus dudas y confirma antes de viajar.</p>
      </div>
    </section>
    <section className="content-width section-space">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Tu próxima aventura empieza aquí</p>
          <h2>Tres experiencias para sorprenderte</h2>
        </div>
        <Link className="text-link" to="/tours">Ver todos los tours →</Link>
      </div>
      <div className="experience-grid">{[tours[3], tours[4], tours[2]].map(tour => <ExperienceCard key={tour.slug} experience={tour} to={`/tours/ciudad-valles/${tour.slug}`} />)}</div>
    </section>
    <section className="home-offroad" ref={offroadRef}>
      <div className="offroad-photo" aria-hidden="true" />
      <div className="offroad-shade" aria-hidden="true" />
      <div className="content-width">
        <p className="eyebrow">Xilitla 4x4</p>
        <h2>La sierra se vive de otra manera</h2>
        <p>Recorre los paisajes de Xilitla en RZR o cuatrimoto. Descubre rutas, miradores y paradas para disfrutar del camino.</p>
        <Link className="button button-light" to="/tours4x4">Explorar rutas 4x4 →</Link>
      </div>
    </section>
    <section className="content-width home-plan section-space">
      <div>
        <p className="eyebrow">Quédate un poco más</p>
        <h2>Tu hospedaje y tus recorridos, en un mismo plan</h2>
        <p>Consulta paquetes desde Xilitla y Ciudad Valles. Elige la combinación de noches, hotel y tours que se ajuste a tu viaje.</p>
        <Link className="button button-primary" to="/paquetes">Ver paquetes con hotel</Link>
      </div>
      <img src="/assets/images/homepage/ciudadvalles.jpeg" width="720" height="480" alt="Paisajes de Ciudad Valles en la Huasteca Potosina" loading="lazy" />
    </section>
    <Followers />
    <BookingSteps />
    <section className="content-width home-team section-space">
      <img src="/assets/images/about/guias.jpeg" width="640" height="480" alt="Equipo de guías de Sorprendente Tour" loading="lazy" />
      <div>
        <p className="eyebrow">Conoce a Sorprendente Tour</p>
        <h2>Personas de aquí, experiencias para recordar</h2>
        <p>Nos apasiona compartir los paisajes y la cultura de la Huasteca Potosina, cuidando los lugares que visitamos.</p>
        <div className="button-row">
          <Link className="text-link" to="/nosotros">Conoce a nuestro equipo →</Link>
          <Link className="text-link" to="/guias">Planea con nuestras guías →</Link>
        </div>
        <button className="video-trigger" type="button" onClick={() => setShowVideo(!showVideo)} aria-expanded={showVideo} aria-controls="home-video">{showVideo ? "Cerrar video" : "Ver video de la Huasteca"}</button>
        {showVideo && <div id="home-video" className="video-frame"><iframe src="https://www.youtube-nocookie.com/embed/D_lZyfIW_Pk?rel=0&start=191" title="Conoce la Huasteca Potosina con Sorprendente Tour" allow="encrypted-media; picture-in-picture" allowFullScreen /></div>}
      </div>
    </section>
  </div>;
}
