import { tours, routes4x4 } from "../data/catalog";
import { toursIDs, tours4X4IDs } from "../data/toursIDs";
import { bundlesIDs } from "../data/bundlesIDs";
const capital = value => value[0].toUpperCase() + value.slice(1);
export const quoteServices = [
  ...tours.map(tour => ({ productId: tour.productId || toursIDs["tour" + capital(tour.slug)], kind: "TOUR", name: tour.name + " — " + tour.destination })),
  ...routes4x4.map(tour => ({ productId: tours4X4IDs["ruta" + capital(tour.slug)], kind: "TOUR4X4", name: tour.name })),
  ...Object.values(bundlesIDs).map((productId, index) => ({ productId, kind: "BUNDLE", name: (index + 1) + " tour(s) y " + (index + 2) + " noches" }))
];
export const vehicles = { quad: "Cuatrimoto", u2p: "Unidad para 2 personas", rzr900: "RZR 900", maverickX3: "Maverick X3", defender: "Defender" };
