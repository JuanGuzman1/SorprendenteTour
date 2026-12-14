import React, { useEffect, useRef } from "react";
import { CountUp } from "countup.js";
import PlayCircleOutlineRoundedIcon from "@mui/icons-material/PlayCircleOutlineRounded";
import { instagramPosts, socialStats } from "../../data/socialStats";
import { SocialIcon } from "../SocialLinks/SocialLinks";
import "./Followers.scss";

const countFormat = new Intl.NumberFormat("es-MX");
const formatCount = stat => countFormat.format(stat.followers) + (stat.approximate ? "+" : "");
const instagram = socialStats.find(stat => stat.id === "instagram");

export default function Followers() {
  const sectionRef = useRef(null);
  const gridRef = useRef(null);
  const numberRefs = useRef([]);

  useEffect(() => {
    const section = sectionRef.current;
    const grid = gridRef.current;
    if (!section || !grid || typeof IntersectionObserver !== "function") return;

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
        if (numberRefs.current[index]) numberRefs.current[index].textContent = formatCount(stat);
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
          suffix: stat.approximate ? "+" : "",
          smartEasingThreshold: 100000,
        });
        if (animation.error) {
          completed += 1;
          numberRefs.current[index].textContent = formatCount(stat);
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

    observer.observe(grid);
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
          <h2 id="followers-title">Sorprendente Tour en redes</h2>
        </div>
        <div className="followers-grid" ref={gridRef}>
          {socialStats.map((stat, index) => (
            <a className="follower-stat" key={stat.id} href={stat.url} target="_blank" rel="noopener noreferrer">
              <div className="follower-icon" aria-hidden="true"><SocialIcon platform={stat.id} /></div>
              <div>
                <p className="followers-number">
                  <span aria-hidden="true" ref={node => { numberRefs.current[index] = node; }}>{formatCount(stat)}</span>
                  <span className="sr-only">{stat.approximate && "Más de "}{countFormat.format(stat.followers)}</span>
                </p>
                <h3>{stat.name}</h3>
                <p className="followers-label">Seguidores</p>
              </div>
            </a>
          ))}
        </div>
        <div className="instagram-heading">
          <h3 id="instagram-gallery-title">Fotos y reels de Instagram</h3>
          <a className="text-link" href={instagram.url} target="_blank" rel="noopener noreferrer">
            @sorprendentetour <span aria-hidden="true">↗</span>
          </a>
        </div>
        <ul className="instagram-gallery" aria-labelledby="instagram-gallery-title">
          {instagramPosts.map(post => <li key={post.url}>
            <a href={post.url} target="_blank" rel="noopener noreferrer"
              aria-label={`Ver ${post.reel ? "reel" : "publicación"} en Instagram. ${post.alt}`}>
              <img src={post.image} alt={post.alt} width={post.width} height={post.height} loading="lazy" decoding="async" />
              {post.reel && <span className="instagram-reel"><PlayCircleOutlineRoundedIcon aria-hidden="true" /></span>}
            </a>
          </li>)}
        </ul>
      </div>
    </section>
  );
}
