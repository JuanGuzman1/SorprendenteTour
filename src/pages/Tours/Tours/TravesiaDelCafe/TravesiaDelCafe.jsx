import React from "react";
import { useParams } from "react-router-dom";
import { BookingIntro, BookingSteps, WhatsAppLink } from "../../../../components/booking/BookingIntro";
import PublishedTourPriceCard from "../../../../components/booking/PublishedTourPriceCard";
import { getExperience } from "../../../../data/catalog";
import { travesiaDelCafe, priceTravesiaDelCafe } from "../../../../data/travesiaDelCafe";
import { formatMoney } from "../../../../utils/guestCheckout";
import "./TravesiaDelCafe.scss";

const photos = [
  ["cosecha-de-cafe.jpg", "Guía recolectando cerezas de café con una canasta de mimbre"],
  ["visitantes-en-la-cosecha.jpg", "Visitantes con canastas que muestran las cerezas que recolectaron"],
  ["grupo-en-el-cafetal.jpg", "Grupo escuchando al guía entre las matas de café"],
  ["cerezas-de-cafe.jpg", "Cerezas maduras de café en la palma de una mano"],
  ["preparacion-de-la-cata.jpg", "Preparación de la cata de café en el cafetal"],
  ["maduracion-del-cafe.jpg", "Cerezas de café de distintos colores en una rama"],
  ["plantulas-de-cafe.jpg", "Bandejas con plántulas de café en la finca", true],
];

export default function TravesiaDelCafe() {
  const { place } = useParams();
  const experience = getExperience(`/tours/${place}/${travesiaDelCafe.id}`);
  return <div className="tour-detail cafe-detail">
    <header className="page-hero cafe-hero">
      <div className="content-width">
        <p className="eyebrow">Cultura cafetalera en Xilitla</p>
        <h1>{travesiaDelCafe.name}</h1>
        <p>Sube en RZR a una finca de la sierra de Xilitla. Conoce cómo se cultiva y se tuesta el café, y prueba una taza preparada con los granos de la finca.</p>
      </div>
    </header>
    <BookingIntro />
    <div className="detail-layout">
      <div className="detail-content published-tour-content">
        <section aria-labelledby="cafe-recorrido">
          <h2 id="cafe-recorrido">Qué harás en el recorrido</h2>
          <p>Pasamos por tu hospedaje en Xilitla entre las 8:00 y las 9:00 a. m. El trayecto en RZR recorre caminos de terracería hasta el cafetal. Allí caminarás entre las matas con la familia cafetalera y aprenderás a reconocer las cerezas maduras.</p>
          <p>Conocerás cómo se separa la pulpa, cómo se seca el grano y cómo se tuesta. La visita termina con una cata de café de la finca. El tour dura de 3½ a 4 horas y el regreso a Xilitla es aproximadamente entre las 11:30 a. m. y las 12:00 p. m.</p>
          {place === "ciudad-valles" && <div className="published-tour-transfer">
            <p>{travesiaDelCafe.vallesTransfer}</p>
            <WhatsAppLink className="text-link" placement="cafe-traslado" experience={{ ...experience, name: "Travesía del Café con traslado desde Ciudad Valles" }}>Cotizar traslado por WhatsApp</WhatsAppLink>
          </div>}
        </section>
        <section aria-labelledby="cafe-fotos">
          <h2 id="cafe-fotos">Fotos del recorrido</h2>
          <div className="published-tour-gallery cafe-gallery">
            {photos.map(([file, alt, portrait]) => (
              <img key={file} src={`/assets/images/tours/travesia-del-cafe/${file}`} alt={alt} width={portrait ? 1086 : 1448} height={portrait ? 1448 : 1086} loading="lazy" decoding="async" />
            ))}
          </div>
        </section>
        <section aria-labelledby="cafe-incluye">
          <h2 id="cafe-incluye">Qué incluye</h2>
          <ul>
            <li>Traslado redondo en RZR desde tu hospedaje en Xilitla.</li>
            <li>Acceso a la finca y recorrido guiado por el cafetal.</li>
            <li>Cata de café y fotos y video del recorrido.</li>
          </ul>
          <p>Los alimentos y el café para llevar se pagan aparte. Puedes solicitar el seguro de viajero por {formatMoney(travesiaDelCafe.insuranceCents)} MXN por persona al reservar.</p>
          <WhatsAppLink className="text-link" placement="cafe-seguro" experience={{ ...experience, name: "Travesía del Café con seguro de viajero" }}>Consultar el seguro por WhatsApp</WhatsAppLink>
        </section>
        <section aria-labelledby="cafe-antes">
          <h2 id="cafe-antes">Antes de ir</h2>
          <p>El recorrido es de dificultad fácil y admite grupos de 2 a 12 personas. Se requieren al menos dos viajeros de 4 años o más. Si viajas con menores, confirma sus edades con el equipo al reservar.</p>
          <p>Lleva ropa cómoda, calzado cerrado y una chamarra ligera. Confirma el horario de recogida con tu guía para la fecha de tu visita.</p>
        </section>
      </div>
      <PublishedTourPriceCard tour={travesiaDelCafe} priceTour={priceTravesiaDelCafe} departure={place} fieldPrefix="cafe" />
    </div>
    <BookingSteps />
  </div>;
}
