import { useEffect, useRef } from "react";

export default function useParallax({ speed = 0.18, maxOffset = 88 } = {}) {
  const sectionRef = useRef(null);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section || typeof window.matchMedia !== "function") return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const smallScreen = window.matchMedia("(max-width: 767px)");
    let frame = 0;
    let visible = true;

    const update = () => {
      frame = 0;
      if (reducedMotion.matches) {
        section.style.removeProperty("--parallax-y");
        return;
      }
      const bounds = section.getBoundingClientRect();
      if (bounds.bottom <= 0 || bounds.top >= window.innerHeight) return;
      const strength = smallScreen.matches ? 0.45 : 1;
      const distance = window.innerHeight / 2 - (bounds.top + bounds.height / 2);
      const limit = maxOffset * strength;
      const offset = Math.max(-limit, Math.min(limit, distance * speed * strength));
      section.style.setProperty("--parallax-y", offset.toFixed(2) + "px");
    };

    const schedule = () => {
      if (!visible || reducedMotion.matches || frame) return;
      frame = window.requestAnimationFrame(update);
    };

    const handleMotionChange = () => {
      if (reducedMotion.matches) {
        window.cancelAnimationFrame(frame);
        frame = 0;
        section.style.removeProperty("--parallax-y");
      } else {
        schedule();
      }
    };

    const observer = typeof IntersectionObserver === "function"
      ? new IntersectionObserver(([entry]) => {
          visible = entry.isIntersecting;
          if (visible) schedule();
        })
      : null;

    observer?.observe(section);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });
    if (reducedMotion.addEventListener) {
      reducedMotion.addEventListener("change", handleMotionChange);
    } else {
      reducedMotion.addListener(handleMotionChange);
    }
    schedule();

    return () => {
      observer?.disconnect();
      window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      if (reducedMotion.removeEventListener) {
        reducedMotion.removeEventListener("change", handleMotionChange);
      } else {
        reducedMotion.removeListener(handleMotionChange);
      }
      section.style.removeProperty("--parallax-y");
    };
  }, [speed, maxOffset]);

  return sectionRef;
}
