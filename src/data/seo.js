import { cities, tours, routes4x4, getExperience } from "./catalog";
import { guides } from "./guides";
import { isPreview } from "../utils/previewMode";
export const siteOrigin = "https://www.sorprendentetour.com";
const pages = {
  "/": ["Tours en la Huasteca Potosina con guías locales", "Explora cascadas, ríos y comunidades con Sorprendente Tour. Tours, paquetes con hotel y rutas 4x4 desde Xilitla y Ciudad Valles."],
  "/tours": ["Tours en la Huasteca Potosina", "Compara recorridos por Tamul, Puente de Dios, El Meco, Minas Viejas y Xilitla. Elige salida desde Xilitla o Ciudad Valles y consulta disponibilidad."],
  "/tours4x4": ["Tours en RZR y cuatrimoto en Xilitla", "Descubre Trinidad, Miradores, Nanacatli y Nacimiento en Xilitla. Consulta duración, vehículo, plazas y cotización por unidad."],
  "/paquetes": ["Paquetes con hotel en la Huasteca Potosina", "Elige paquetes de hospedaje y recorridos desde Xilitla o Ciudad Valles. Compara noches, tours y opciones de hotel y pide tu cotización."],
  "/guias": ["Guías de viaje a la Huasteca Potosina", "Planea dónde hospedarte, qué hacer en tres días y cómo elegir cascadas para un viaje en familia. Descubre nuestras guías locales."],
  "/nosotros": ["Nuestro equipo de guías locales", "Conoce a Sorprendente Tour y a nuestro equipo de guías de la Huasteca Potosina. Naturaleza, cultura y atención para planear tu visita."],
  "/contacto": ["Contacto y cotizaciones en la Huasteca Potosina", "Cotiza tours, paquetes con hotel y rutas 4x4 con Sorprendente Tour. Contáctanos por WhatsApp, teléfono o correo."],
  "/terminos-y-condiciones": ["Términos y condiciones", "Consulta las condiciones de los servicios y reservas de Sorprendente Tour. Confirma las políticas aplicables a tu recorrido antes de reservar."],
  "/galeria": ["Galería de recorridos y hospedaje", "Conoce fotografías de recorridos y opciones de hospedaje en la Huasteca Potosina con Sorprendente Tour."],
  "/galeria/tours": ["Fotografías de nuestros tours", "Explora fotografías de experiencias y paisajes de la Huasteca Potosina. Encuentra inspiración para tu próximo recorrido."],
  "/galeria/hoteles": ["Opciones de hotel en Xilitla y Ciudad Valles", "Explora opciones de hospedaje para tu paquete en la Huasteca Potosina. Consulta disponibilidad y ocupación con Sorprendente Tour."],
  "/galeria/hoteles/xilitla": ["Hoteles en Xilitla", "Conoce fotografías y opciones de hospedaje en Xilitla para tu viaje a la Huasteca Potosina. Consulta disponibilidad con nuestro equipo."],
  "/galeria/hoteles/ciudad-valles": ["Hoteles en Ciudad Valles", "Conoce fotografías y opciones de hotel en Ciudad Valles para tu paquete con recorridos en la Huasteca Potosina."]
};
export const privatePaths = isPreview ? ["/checkout"] : ["/checkout", "/admin", "/admin/cotizaciones"];
export const legacyRedirects = { "/login": "/checkout", "/confirmar-registro": "/checkout", "/reservaciones": "/checkout" };
export const publicPaths = [...Object.keys(pages), ...Object.keys(cities).flatMap(city => ["/tours/" + city, "/paquetes/" + city, ...tours.map(tour => "/tours/" + city + "/" + tour.slug)]), ...routes4x4.map(tour => "/tours4x4/" + tour.slug), ...guides.map(guide => "/guias/" + guide.slug)];
export function pageMeta(pathname) {
  const path = pathname.replace(/\/+$/, "") || "/";
  const experience = getExperience(path);
  const guide = guides.find(item => path === "/guias/" + item.slug);
  let info = pages[path];
  if (experience) info = [experience.destination + " | " + experience.name + " desde " + experience.city, experience.name + " desde " + experience.city + ": " + experience.destination + ". " + experience.duration + ". Consulta inclusiones y disponibilidad; cotización " + experience.unit + "."];
  if (path.startsWith("/tours/") && path.split("/").length === 3 && cities[path.split("/")[2]]) {
    const city = cities[path.split("/")[2]];
    info = ["Tours desde " + city + " en la Huasteca Potosina", "Explora cascadas, ríos y cultura con salida desde " + city + ". Compara los destinos del catálogo y confirma punto de encuentro, horario y disponibilidad."];
  }
  if (experience?.type === "paquete") info = [experience.name + " en la Huasteca Potosina", "Elige noches, recorridos y hotel desde " + experience.city + ". Consulta ocupación, alimentos, traslados y disponibilidad para las fechas de tu viaje."];
  if (guide) info = [guide.title, guide.description];
  const isPublic = publicPaths.includes(path);
  if (!info) info = privatePaths.includes(path) ? [{
    "/checkout": "Carrito de compras",
    "/admin": "Administración",
    "/admin/cotizaciones": "Administración de cotizaciones",
  }[path], isPreview ? "Comparte tu selección con Sorprendente Tour para coordinar tu recorrido." : "Completa tu compra con correo y celular. Confirma tus recorridos con Sorprendente Tour sin crear una cuenta."] : ["Página no encontrada", "La página que buscas no está disponible. Explora nuestros tours o vuelve al inicio."];
  return {
    title: info[0] + " | Sorprendente Tour",
    description: info[1],
    canonical: siteOrigin + (path === "/" ? "/" : path),
    robots: isPreview ? "noindex,nofollow" : isPublic ? "index,follow" : "noindex,follow",
    image: siteOrigin + (experience?.image || guide?.image || "/assets/images/optimized/tamul-1600.webp"),
    isPublic,
    path
  };
}
export function breadcrumbs(pathname) {
  const result = [{
    name: "Inicio",
    path: "/"
  }];
  const parts = pathname.split("/").filter(Boolean);
  const labels = {
    tours: "Tours",
    paquetes: "Paquetes con hotel",
    tours4x4: "Xilitla 4x4",
    guias: "Guías",
    galeria: "Galería",
    hoteles: "Hoteles",
    ...cities
  };
  for (let index = 0; index < parts.length; index++) {
    const path = "/" + parts.slice(0, index + 1).join("/");
    const exp = getExperience(path);
    const guide = guides.find(item => item.slug === parts[index]);
    result.push({
      name: labels[parts[index]] || exp?.name || guide?.title || pageMeta(path).title.split(" | ")[0],
      path
    });
  }
  return result;
}
export function structuredData(pathname) {
  const data = [{
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "Sorprendente Tour",
    url: siteOrigin,
    logo: siteOrigin + "/assets/logo.png",
    telephone: "+52-444-189-0212",
    email: "sorprendentetour@gmail.com",
    address: {
      "@type": "PostalAddress",
      streetAddress: "Miguel Hidalgo 203, Zona Centro",
      addressLocality: "Xilitla",
      addressRegion: "San Luis Potosí",
      postalCode: "79900",
      addressCountry: "MX"
    }
  }];
  if (pathname !== "/" && pageMeta(pathname).isPublic) data.push({
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: breadcrumbs(pathname).map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: siteOrigin + item.path
    }))
  });
  return data;
}
