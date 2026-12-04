import React from "react";
import { useLocation } from "react-router-dom";
import WhatsAppIcon from "@mui/icons-material/WhatsApp";
import { getExperience } from "../../data/catalog";
import { trackWhatsApp, whatsappUrl } from "../../utils/analytics";
import "./Whatsapp.scss";
export default function Whatsapp() {
  const {
    pathname
  } = useLocation();
  const experience = getExperience(pathname);
  return <a href={whatsappUrl(experience)} className="whatsapp-float" target="_blank" rel="noopener noreferrer" aria-label={experience ? "Consultar por WhatsApp: " + experience.name : "Consultar por WhatsApp"} onClick={() => trackWhatsApp(experience?.slug, "flotante")}>
    <span className="whatsapp-bubble">¿tienes dudas? , <strong>Cotiza aqui</strong></span>
    <WhatsAppIcon aria-hidden="true" />
  </a>;
}
