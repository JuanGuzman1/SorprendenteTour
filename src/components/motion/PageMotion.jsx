import React, { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import "./PageMotion.scss";

export default function PageMotion({ children }) {
  const { pathname } = useLocation();
  const rootRef = useRef(null);
  useEffect(() => {
    const root = rootRef.current;
    if (!root || typeof IntersectionObserver !== "function" || typeof window.matchMedia !== "function") return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (motion.matches) return;
    const targets = Array.from(root.querySelectorAll(".experience-card, .home-benefits > div, .booking-steps, .home-plan > *, .home-team > *, .follower-stat, .catalog-help, .guide-article > section"));
    const timers = new Set();
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const element = entry.target;
        element.classList.add("is-revealed");
        observer.unobserve(element);
        const timer = window.setTimeout(() => {
          element.classList.remove("scroll-reveal", "is-revealed");
          element.style.removeProperty("--reveal-delay");
          timers.delete(timer);
        }, 900);
        timers.add(timer);
      });
    }, { threshold: 0.08, rootMargin: "0px 0px -24px 0px" });
    targets.forEach((element, index) => {
      if (element.getBoundingClientRect().top < window.innerHeight) return;
      element.style.setProperty("--reveal-delay", (index % 3) * 65 + "ms");
      element.classList.add("scroll-reveal");
      observer.observe(element);
    });
    const reset = () => {
      observer.disconnect();
      timers.forEach(timer => window.clearTimeout(timer));
      targets.forEach(element => { element.classList.remove("scroll-reveal", "is-revealed"); element.style.removeProperty("--reveal-delay"); });
    };
    const handleMotion = () => { if (motion.matches) reset(); };
    if (motion.addEventListener) motion.addEventListener("change", handleMotion);
    else motion.addListener(handleMotion);
    return () => {
      reset();
      if (motion.removeEventListener) motion.removeEventListener("change", handleMotion);
      else motion.removeListener(handleMotion);
    };
  }, [pathname]);
  return <div key={pathname} className="route-motion" ref={rootRef}>{children}</div>;
}
