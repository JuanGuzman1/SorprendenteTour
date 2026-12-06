import React from "react";
import { useParams } from "react-router-dom";
import { BookingIntro, BookingSteps, WhatsAppLink } from "../../../../components/booking/BookingIntro";
import PublishedTourPriceCard from "../../../../components/booking/PublishedTourPriceCard";
import { getExperience } from "../../../../data/catalog";
import { grutaDeXilo, priceGrutaDeXilo } from "../../../../data/grutaDeXilo";
import { formatMoney } from "../../../../utils/guestCheckout";
import "./GrutaDeXilo.scss";

const photos = [
  ["grupo-en-la-gruta.jpg", "Cuatro visitantes con cascos junto a una corriente de agua dentro de la gruta"],
  ["paredes-de-la-gruta.jpg", "Un visitante ilumina las paredes de la cueva con su lámpara frontal"],
  ["agua-entre-rocas.jpg", "Un visitante sentado junto al agua que baja por las formaciones rocosas"],
  ["cascada-interior.jpg", "Un visitante junto a una pequeña cascada bajo la bóveda de la gruta"],
  ["paso-entre-formaciones.jpg", "Paso estrecho con agua y roca iluminada por una lámpara frontal"],
];

export default function GrutaDeXilo() {
  const { place } = useParams();
  const experience = getExperience(`/tours/${place}/${grutaDeXilo.id}`);
  return <div className="tour-detail xilo-detail">
    <header className="page-hero xilo-hero">
      <div className="content-width">
        <p className="eyebrow">Tour nocturno en Xilitla</p>
        <h1>Gruta de Xilo</h1>
        <p>Recorre una cueva de la sierra de Xilitla con casco y lámpara. Descubre cómo el agua ha formado sus galerías, cascadas y pozas naturales.</p>
      </div>
    </header>
    <BookingIntro />
    <div className="detail-layout">
      <div className="detail-content published-tour-content">
        <section aria-labelledby="xilo-route">
          <h2 id="xilo-route">Qué harás en el recorrido</h2>
          <p>Desde Xilitla la salida es alrededor de las 7:00 p. m. En el acceso caminarás de 15 a 20 minutos por la selva. Ya dentro, recorrerás unos 900 metros entre estalactitas, estalagmitas y tramos de roca húmeda hasta las pozas de la gruta.</p>
          <p>La experiencia dura unas tres horas. El regreso a Xilitla es alrededor de las 10:00 p. m.</p>
          {place === "ciudad-valles" && <div className="published-tour-transfer">
            <p>{grutaDeXilo.vallesTransfer}</p>
            <WhatsAppLink className="text-link" placement="xilo-traslado" experience={{ ...experience, name: "Gruta de Xilo con traslado desde Ciudad Valles" }}>Cotizar traslado por WhatsApp</WhatsAppLink>
          </div>}
        </section>
        <section aria-labelledby="xilo-photos">
          <h2 id="xilo-photos">Fotos del recorrido</h2>
          <div className="published-tour-gallery xilo-gallery">{photos.map(([file, alt]) => <img key={file} src={`/assets/images/tours/gruta-de-xilo/${file}`} alt={alt} width="768" height="1024" loading="lazy" decoding="async" />)}</div>
        </section>
        <section aria-labelledby="xilo-includes">
          <h2 id="xilo-includes">Qué incluye</h2>
          <ul>
            <li>Acceso a la gruta y recorrido guiado.</li>
            <li>Casco y lámpara frontal de uso obligatorio.</li>
            <li>Traslado redondo en RZR desde tu hospedaje en Xilitla.</li>
            <li>Botiquín de primeros auxilios, seguro de viaje y fotos y video del tour.</li>
          </ul>
          <p>El tour no incluye alimentos ni bebidas. El traslado desde Ciudad Valles se cotiza aparte.</p>
        </section>
        <section aria-labelledby="xilo-before">
          <h2 id="xilo-before">Antes de ir</h2>
          <p>El recorrido es de dificultad moderada para grupos de 2 a 8 personas y está disponible desde los 8 años. Hay zonas estrechas donde tendrás que agacharte y pasar sobre roca húmeda.</p>
          <p>Lleva calzado cerrado con buen agarre que se pueda mojar, una muda seca y una chamarra ligera. Si tienes claustrofobia o alguna condición que afecte tu movilidad, coméntalo con el equipo antes de reservar.</p>
        </section>
      </div>
      <PublishedTourPriceCard tour={grutaDeXilo} priceTour={priceGrutaDeXilo} departure={place} fieldPrefix="xilo">
        <div className="xilo-private">
          <h3>Tour privado</h3>
          <p>{formatMoney(grutaDeXilo.privateCents)} MXN por persona.</p>
          <WhatsAppLink className="text-link" placement="xilo-privado" experience={{ ...experience, name: "Gruta de Xilo en tour privado" }}>Cotizar tour privado por WhatsApp</WhatsAppLink>
        </div>
      </PublishedTourPriceCard>
    </div>
    <BookingSteps />
  </div>;
}
