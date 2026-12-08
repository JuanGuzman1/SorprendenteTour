import React from "react";
import { useParams } from "react-router-dom";
import { BookingIntro, BookingSteps, WhatsAppLink } from "../../../components/booking/BookingIntro";
import PublishedTourPriceCard from "../../../components/booking/PublishedTourPriceCard";
import { adventureDetails, adventurePhoto } from "../../../data/adventureDetails";
import { priceAdventureTour } from "../../../data/adventureTours";
import { getExperience } from "../../../data/catalog";
import { formatMoney } from "../../../utils/guestCheckout";
import "./AdventureTour.scss";

export default function AdventureTour({ tour }) {
  const { place } = useParams();
  const experience = getExperience(`/tours/${place}/${tour.id}`);
  const details = adventureDetails[tour.id];
  return <div className="tour-detail adventure-tour">
    <header className="page-hero adventure-hero" style={{ "--tour-photo": `url("${experience.image}")` }}>
      <div className="content-width">
        <p className="eyebrow">{details.destination}</p>
        <h1>{tour.name}</h1>
        <p>{details.intro}</p>
      </div>
    </header>
    <BookingIntro />
    <div className="detail-layout">
      <div className="detail-content published-tour-content">
        <section aria-labelledby="adventure-route">
          <h2 id="adventure-route">Qué harás en el recorrido</h2>
          {details.itinerary.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
          {place === "ciudad-valles" && tour.vallesTransfer && <div className="published-tour-transfer">
            <p>{tour.vallesTransfer}</p>
            <WhatsAppLink className="text-link" placement="traslado-tour" experience={{ ...experience, name: `${tour.name} con traslado desde Ciudad Valles` }}>Cotizar traslado por WhatsApp</WhatsAppLink>
          </div>}
        </section>
        <section aria-labelledby="adventure-photos">
          <h2 id="adventure-photos">Fotos del recorrido</h2>
          <div className="published-tour-gallery adventure-gallery">
            {details.photos.map(([file, alt, width, height]) => {
              const src = adventurePhoto(tour.id, file);
              return <a key={file} href={src} target="_blank" rel="noopener noreferrer">
                <img src={src} alt={alt} width={width} height={height} loading="lazy" decoding="async" />
              </a>;
            })}
          </div>
        </section>
        <section aria-labelledby="adventure-included">
          <h2 id="adventure-included">Qué incluye</h2>
          <ul>{details.included.map(line => <li key={line}>{line}</li>)}</ul>
          {tour.insuranceCents && <>
            <p>Puedes agregar un seguro de viajero por {formatMoney(tour.insuranceCents)} MXN por persona al reservar.</p>
            <WhatsAppLink className="text-link" placement="seguro-tour" experience={{ ...experience, name: `${tour.name} con seguro de viajero` }}>Consultar el seguro por WhatsApp</WhatsAppLink>
          </>}
        </section>
        <section aria-labelledby="adventure-requirements">
          <h2 id="adventure-requirements">Antes de ir</h2>
          <p>{details.requirements}</p>
          <p>{details.gear}</p>
        </section>
      </div>
      <PublishedTourPriceCard key={tour.id} tour={tour} priceTour={priceAdventureTour} departure={place} fieldPrefix={tour.id}>
        {tour.privateCents && <div className="adventure-private">
          <h3>Tour privado</h3>
          <p>{formatMoney(tour.privateCents)} MXN {tour.privateAdditionalCents ? `para una persona y ${formatMoney(tour.privateAdditionalCents)} MXN por cada persona adicional.` : "por persona."}</p>
          <WhatsAppLink className="text-link" placement="tour-privado" experience={{ ...experience, name: `${tour.name} en tour privado` }}>Cotizar tour privado por WhatsApp</WhatsAppLink>
        </div>}
      </PublishedTourPriceCard>
    </div>
    <BookingSteps />
  </div>;
}
