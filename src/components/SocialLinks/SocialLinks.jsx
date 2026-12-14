import React, { useRef, useState } from "react";
import FacebookIcon from "@mui/icons-material/Facebook";
import InstagramIcon from "@mui/icons-material/Instagram";
import MusicNoteRoundedIcon from "@mui/icons-material/MusicNoteRounded";
import ShareRoundedIcon from "@mui/icons-material/ShareRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import { socialStats } from "../../data/socialStats";
import "./SocialLinks.scss";

const icons = { facebook: FacebookIcon, instagram: InstagramIcon, tiktok: MusicNoteRoundedIcon };

export function SocialIcon({ platform }) {
  const Icon = icons[platform];
  return <Icon aria-hidden="true" />;
}

export default function FloatingSocialLinks() {
  const [expanded, setExpanded] = useState(false);
  const toggle = useRef(null);

  function closeWithEscape(event) {
    if (event.key !== "Escape" || !expanded) return;
    event.stopPropagation();
    setExpanded(false);
    toggle.current?.focus();
  }

  return <div className="floating-socials" data-expanded={expanded} onKeyDown={closeWithEscape}>
    <button type="button" className="floating-social-toggle" ref={toggle}
      aria-label={expanded ? "Cerrar redes sociales" : "Abrir redes sociales"}
      aria-expanded={expanded} aria-controls="floating-social-links"
      onClick={() => setExpanded(value => !value)}>
      {expanded ? <CloseRoundedIcon aria-hidden="true" /> : <ShareRoundedIcon aria-hidden="true" />}
    </button>
    <nav id="floating-social-links" className="floating-social-links" aria-label="Redes sociales flotantes">
      {socialStats.map(({ id, name, url }) => <a key={id} className={`floating-social-link social-${id}`}
        aria-label={name} title={name} href={url} target="_blank" rel="noopener noreferrer"
        onClick={() => { if (expanded) { setExpanded(false); toggle.current?.focus(); } }}>
        <SocialIcon platform={id} />
      </a>)}
    </nav>
  </div>;
}
