import React, { useEffect, useRef } from "react";
import { CountUp } from "countup.js";
import FacebookIcon from "@mui/icons-material/Facebook";
import InstagramIcon from "@mui/icons-material/Instagram";
import MusicNoteRoundedIcon from "@mui/icons-material/MusicNoteRounded";
import { socialStats } from "../../data/socialStats";
import "./Followers.scss";

const icons = { facebook: FacebookIcon, instagram: InstagramIcon, tiktok: MusicNoteRoundedIcon };
const formatCount = value => new Intl.NumberFormat("es-MX").format(value) + "+";

export default function Followers() {
  const sectionRef = useRef(null);
  const numberRefs = useRef([]);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section || typeof IntersectionObserver !== "function") return;

    const motion = typeof window.matchMedia === "function"
      ? window.matchMedia("(prefers-reduced-motion: reduce)")
      : null;
    if (motion?.matches) return;

    let played = false;
    let animations = [];
    let completed = 0;

    const finish = () => {
      animations.forEach(animation => animation.reset());
      animations = [];
      socialStats.forEach((stat, index) => {
        if (numberRefs.current[index]) numberRefs.current[index].textContent = formatCount(stat.followers);
      });
      section.dataset.countState = "complete";
    };

    const observer = new IntersectionObserver(entries => {
      if (played || !entries.some(entry => entry.isIntersecting && entry.intersectionRatio >= 0.25)) return;
      played = true;
      observer.disconnect();
      section.dataset.countState = "counting";
      animations = socialStats.map((stat, index) => {
        const animation = new CountUp(numberRefs.current[index], stat.followers, {
          startVal: 0,
          duration: 1.8,
          separator: ",",
          suffix: "+",
          smartEasingThreshold: 100000,
        });
        if (animation.error) {
          completed += 1;
          numberRefs.current[index].textContent = formatCount(stat.followers);
        } else {
          animation.start(() => {
            completed += 1;
            if (completed === socialStats.length) section.dataset.countState = "complete";
          });
        }
        return animation;
      });
      if (completed === socialStats.length) section.dataset.countState = "complete";
    }, { threshold: 0.25 });

    const handleMotionChange = () => {
      if (!motion.matches) return;
      played = true;
      observer.disconnect();
      finish();
    };

    observer.observe(section);
    if (motion?.addEventListener) {
      motion.addEventListener("change", handleMotionChange);
    } else {
      motion?.addListener(handleMotionChange);
    }

    return () => {
      observer.disconnect();
      animations.forEach(animation => animation.reset());
      if (motion?.removeEventListener) {
        motion.removeEventListener("change", handleMotionChange);
      } else {
        motion?.removeListener(handleMotionChange);
      }
    };
  }, []);

  return (
    <section className="followers-section" ref={sectionRef} aria-labelledby="followers-title" data-count-state="idle">
      <div className="content-width">
        <div className="followers-heading">
          <p className="eyebrow">La aventura también se comparte</p>
          <h2 id="followers-title">Una comunidad que sigue explorando</h2>
          <p>Gracias por acompañarnos y compartir tu amor por la Huasteca Potosina.</p>
        </div>
        <div className="followers-grid">
          {socialStats.map((stat, index) => {
            const Icon = icons[stat.id];
            return (
              <article className="follower-stat" key={stat.id}>
                <div className="follower-icon" aria-hidden="true"><Icon /></div>
                <div>
                  <p className="followers-number">
                    <span aria-hidden="true" ref={node => { numberRefs.current[index] = node; }}>{formatCount(stat.followers)}</span>
                    <span className="sr-only">Más de {new Intl.NumberFormat("es-MX").format(stat.followers)} seguidores</span>
                  </p>
                  <h3>{stat.name}</h3>
                  <p className="followers-label">Seguidores</p>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
