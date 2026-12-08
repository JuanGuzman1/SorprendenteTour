import { grutaDeXilo } from "./grutaDeXilo";
import { travesiaDelCafe } from "./travesiaDelCafe";
import { adventureTours } from "./adventureTours";
import { adventureDetails, adventurePhoto } from "./adventureDetails";

export const cities = {
  xilitla: "Xilitla",
  "ciudad-valles": "Ciudad Valles"
};

// Most rates are loaded from the catalog API. Some tours use published age-based rates.
export const tours = [{
  slug: "zacahuil",
  name: "Tour Zacahuil",
  destination: "Jardín Surrealista y Xilitla",
  activity: "Jardines, cultura y naturaleza",
  duration: "Un día · confirmar horario",
  image: "/assets/images/tours/zacahuil/image1.jpg"
}, {
  slug: "bocoles",
  name: "Tour Bocoles",
  destination: "Minas Viejas y Micos",
  activity: "Cascadas y actividades acuáticas",
  duration: "Un día · confirmar horario",
  image: "/assets/images/tours/bocoles/image3.jpeg"
}, {
  slug: "enchiladas",
  name: "Tour Enchiladas",
  destination: "Cascada de Tamul y Cueva del Agua",
  activity: "Paseo en canoa y naturaleza",
  duration: "Un día · confirmar horario",
  image: "/assets/images/tours/enchiladas/image3.jpeg"
}, {
  slug: "acamayas",
  name: "Tour Acamayas",
  destination: "Cascadas del Meco y El Salto",
  activity: "Canoa, miradores y río",
  duration: "Un día · confirmar horario",
  image: "/assets/images/tours/acamayas/image5.jpg"
}, {
  slug: "mojarras",
  name: "Tour Mojarras",
  destination: "Puente de Dios y Tamasopo",
  activity: "Cascadas y senderos · variante a elegir",
  duration: "Un día · confirmar horario",
  image: "/assets/images/tours/mojarras/image1.jpg"
}, {
  slug: "marranada",
  name: "Tour Marranada",
  destination: "Media Luna",
  activity: "Naturaleza y actividades acuáticas",
  duration: "Confirmar duración",
  image: "/assets/images/tours/marranada/image3.jpg"
}, {
  slug: "arqueologico",
  name: "Tour Arqueológico",
  destination: "Tamtoc y la cultura huasteca",
  activity: "Arqueología y cultura",
  duration: "Un día · confirmar horario",
  image: "/assets/images/tours/arqueologico/image1.jpg"
}, {
  slug: grutaDeXilo.id,
  productId: grutaDeXilo.id,
  name: grutaDeXilo.name,
  destination: "Exploración nocturna en Xilitla",
  activity: "Caminata, formaciones rocosas y pozas naturales",
  duration: "3 horas aprox. · desde 8 años",
  image: "/assets/images/tours/gruta-de-xilo/grupo-en-la-gruta.jpg",
  priceFromCents: grutaDeXilo.adultCents,
  vallesTransfer: grutaDeXilo.vallesTransfer,
}, {
  slug: travesiaDelCafe.id,
  productId: travesiaDelCafe.id,
  name: travesiaDelCafe.name,
  destination: "Finca cafetalera de Xilitla",
  activity: "Cafetal, paseo en RZR y cata de café",
  duration: "3½ a 4 horas · dificultad fácil",
  image: "/assets/images/tours/travesia-del-cafe/grupo-en-el-cafetal.jpg",
  priceFromCents: travesiaDelCafe.adultCents,
  vallesTransfer: travesiaDelCafe.vallesTransfer,
}, ...adventureTours.map(tour => {
  const { destination, activity, duration, photos } = adventureDetails[tour.id];
  return {
    slug: tour.id,
    productId: tour.id,
    name: tour.name,
    destination,
    activity,
    duration,
    image: adventurePhoto(tour.id, photos[0][0]),
    priceFromCents: tour.adultCents,
    vallesTransfer: tour.vallesTransfer,
  };
})];
export const routes4x4 = [{
  slug: "trinidad",
  name: "Ruta Trinidad",
  destination: "Bosque de niebla de Xilitla",
  duration: "5 horas aprox.",
  activity: "Sierra, senderismo y miradores",
  image: "/assets/images/tours4x4/trinidad/circle-1.jpg"
}, {
  slug: "surrealista",
  name: "Tour Surrealista",
  destination: "Paisajes de Xilitla",
  duration: "1 h 20 min aprox.",
  activity: "Miradores y paradas para fotos",
  image: "/assets/images/tours4x4/surrealista/circle-1.jpg"
}, {
  slug: "nacimiento",
  name: "Nacimiento Off Road",
  destination: "Nacimiento de Xilitla y Huichihuayán",
  duration: "5 horas aprox.",
  activity: "Terracería y actividades acuáticas",
  image: "/assets/images/tours4x4/nacimiento/circle-1.jpg"
}, {
  slug: "miradores",
  name: "Ruta Miradores",
  destination: "Sierra y miradores de Xilitla",
  duration: "2 h 30 min aprox.",
  activity: "Paisajes, caminos y fotografía",
  image: "/assets/images/tours4x4/miradores/circle-1.jpg"
}, {
  slug: "nanacatli",
  name: "Ruta Nanacatli",
  destination: "Aldea Nanacatli",
  duration: "1 h 20 min aprox.",
  activity: "Paseo por la aldea y fotografías",
  image: "/assets/images/tours4x4/nanacatli/circle-1.jpg"
}];
export function getExperience(pathname) {
  const parts = pathname.split("/").filter(Boolean);
  if (parts[0] === "tours" && cities[parts[1]] && parts.length === 3) {
    const tour = tours.find(item => item.slug === parts[2]);
    return tour ? {
      ...tour,
      city: cities[parts[1]],
      unit: "por persona",
      type: "tour"
    } : null;
  }
  if (parts[0] === "tours4x4" && parts.length === 2) {
    const tour = routes4x4.find(item => item.slug === parts[1]);
    return tour ? {
      ...tour,
      city: "Xilitla",
      unit: "por vehículo",
      type: "4x4"
    } : null;
  }
  if (parts[0] === "paquetes" && cities[parts[1]] && parts.length === 2) return {
    slug: `paquetes-${parts[1]}`,
    name: `Paquetes con hotel en ${cities[parts[1]]}`,
    destination: "Hospedaje y recorridos en la Huasteca Potosina",
    city: cities[parts[1]],
    duration: "De 1 tour y 2 noches a 6 tours y 7 noches",
    unit: "por persona según ocupación",
    type: "paquete"
  };
  return null;
}
