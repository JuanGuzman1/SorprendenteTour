import { trackPageView } from "../../utils/analytics";
import React, { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { breadcrumbs, pageMeta, structuredData } from "../../data/seo";
export default function RouteMetadata() {
  const {
    pathname
  } = useLocation();
  const meta = pageMeta(pathname);
  useEffect(() => {
    document.title = meta.title;
    document.documentElement.lang = "es-MX";
    const setMeta = (name, content, property = false) => {
      let element = document.querySelector("meta[" + (property ? "property" : "name") + "='" + name + "']");
      if (!element) {
        element = document.createElement("meta");
        element.setAttribute(property ? "property" : "name", name);
        document.head.appendChild(element);
      }
      element.content = content;
    };
    setMeta("description", meta.description);
    setMeta("robots", meta.robots);
    setMeta("og:title", meta.title, true);
    setMeta("og:description", meta.description, true);
    setMeta("og:url", meta.canonical, true);
    setMeta("og:image", meta.image, true);
    setMeta("twitter:title", meta.title);
    setMeta("twitter:description", meta.description);
    setMeta("twitter:image", meta.image);
    let canonical = document.querySelector("link[rel='canonical']");
    if (!canonical) {
      canonical = document.createElement("link");
      canonical.rel = "canonical";
      document.head.appendChild(canonical);
    }
    canonical.href = meta.canonical;
    let schema = document.getElementById("route-schema");
    if (!schema) {
      schema = document.createElement("script");
      schema.type = "application/ld+json";
      schema.id = "route-schema";
      document.head.appendChild(schema);
    }
    schema.textContent = JSON.stringify(structuredData(pathname));
    trackPageView(meta.title);
    window.scrollTo(0, 0);
  }, [pathname, meta.title, meta.description, meta.robots, meta.canonical, meta.image]);
  if (pathname === "/" || !meta.isPublic) return null;
  const items = breadcrumbs(pathname);
  return <nav className="breadcrumbs content-width" aria-label="Ruta de navegación">
    {items.map((item, index) => <React.Fragment key={item.path}>
      {index > 0 && <span aria-hidden="true">/</span>}{" "}{index === items.length - 1 ? <span aria-current="page">{item.name}</span> : <Link to={item.path}>{item.name}</Link>}
    </React.Fragment>)}
  </nav>;
}
