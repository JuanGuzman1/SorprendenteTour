import React from "react";
import { Link } from "react-router-dom";
import { WhatsAppLink } from "./BookingIntro";
export default function BundleInformation({
  city,
  slug
}) {
  return <section className="content-width section-space bundle-information">
    <div>
      <p className="eyebrow">Antes de tu llegada</p>
      <h2>
        Organiza tu estancia en
        {" "}{city}
      </h2>
      <p>Planea llegar el día anterior a tu primer recorrido. Confirma con nuestro equipo el horario de llegada, los puntos de encuentro y el traslado desde tu hospedaje.</p>
      <p>Si necesitas traslado desde un aeropuerto o deseas agregar actividades, solicítalo al cotizar. Estos servicios se confirman por separado y pueden tener costo adicional.</p>
    </div>
    <div>
      <h2>Qué llevar</h2>
      <p>Toalla, traje de baño, ropa cómoda, calzado acuático y tenis con agarre. Lleva protección solar, repelente, gorra y una muda de ropa según las actividades confirmadas.</p>
      <p>Comparte las edades de los viajeros y cualquier necesidad de movilidad para elegir los recorridos adecuados.</p>
    </div>
    <div className="catalog-help">
      <h2>Elige tu hospedaje y consulta tu paquete</h2>
      <p>Confirma el hotel, el tipo de habitación, la ocupación y los alimentos incluidos. Cena, propinas y actividades adicionales se revisan en tu cotización.</p>
      <div className="button-row">
        <WhatsAppLink placement="paquete" />
        <Link className="button button-outline" to="/contacto">Pedir cotización por formulario</Link>
      </div>
      <Link className="text-link" to={"/galeria/hoteles/" + slug}>
        Ver hoteles en
        {" "}{city}{" "}{' '}{" "}
        →
      </Link>
    </div>
  </section>;
}
