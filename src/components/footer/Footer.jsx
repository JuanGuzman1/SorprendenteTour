import { WhatsAppLink } from "../booking/BookingIntro";
import React from "react";
import { Link } from "react-router-dom";
import { isPreview } from "../../utils/previewMode";
export default function Footer() {
  return <footer className="site-footer">
    <div className="content-width footer-grid">
      <div>
        <Link to="/"><img src="/assets/logo.png" width="160" height="76" alt="Sorprendente Tour, inicio" /></Link>
        <p>Explora la Huasteca Potosina con guías locales.</p>
      </div>
      <nav aria-label="Explorar">
        <h2>Planea tu viaje</h2>
        <Link to="/tours">Tours por destino</Link>
        <Link to="/paquetes">Paquetes con hotel</Link>
        <Link to="/tours4x4">Xilitla 4x4</Link>
        <Link to="/guias">Guías de viaje</Link>
        <Link to="/galeria">Galería</Link>
      </nav>
      <nav aria-label="Información">
        <h2>Conócenos</h2>
        <Link to="/nosotros">Nuestro equipo</Link>
        <Link to="/contacto">Contacto</Link>
        <Link to="/terminos-y-condiciones">Términos y condiciones</Link>
        {!isPreview && <Link to="/admin/cotizaciones">Acceso administrativo</Link>}
      </nav>
      <div>
        <h2>Contacto directo</h2>
        <WhatsAppLink className="footer-whatsapp" placement="pie-de-pagina">Consultar por WhatsApp →</WhatsAppLink>
        <a href="tel:+524441890212">+52 444 189 0212</a>
        <a href="tel:+524896880496">+52 489 688 0496</a>
        <a href="mailto:sorprendentetour@gmail.com">sorprendentetour@gmail.com</a>
        <p>
          Miguel Hidalgo 203, Zona Centro,
          <br />
          Xilitla, San Luis Potosí, C. P. 79900
        </p>
      </div>
    </div>
    <p className="footer-copy">
      ©
      {" "}{new Date().getFullYear()}{" "}{' '}{" "}
      Sorprendente Tour. Todos los derechos reservados.
    </p>
  </footer>;
}
