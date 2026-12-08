const vallesTransfer = "El traslado desde Ciudad Valles se cotiza aparte. También puedes llegar a Xilitla por tu cuenta.";
const xilitlaTransfer = "Incluye traslado redondo desde tu hospedaje en Xilitla.";

const adventureTours = [
  {
    id: "rafting-rio-tampaon",
    name: "Rafting en el Río Tampaón",
    adultCents: 195000,
    minAge: 8,
    minGroup: 5,
    maxGroup: 12,
    minStandard: 5,
    standardUnit: "8 años o más",
    meal: true,
    xilitlaTransfer: "Incluye traslado redondo desde tu hospedaje en Xilitla o Ciudad Valles.",
  },
  {
    id: "amanecer-de-nubes",
    name: "Amanecer de Nubes",
    adultCents: 170000,
    minAge: 8,
    minGroup: 2,
    maxGroup: 12,
    minStandard: 2,
    standardUnit: "8 años o más",
    privateCents: 195000,
    insuranceCents: 8000,
    vallesTransfer,
    xilitlaTransfer,
  },
  {
    id: "olla-de-la-luz",
    name: "Olla de la Luz",
    adultCents: 180000,
    minAge: 8,
    minGroup: 2,
    maxGroup: 12,
    minStandard: 2,
    standardUnit: "8 años o más",
    privateCents: 205000,
    insuranceCents: 8000,
    vallesTransfer,
    xilitlaTransfer,
  },
  {
    id: "tour-sotano-de-las-golondrinas",
    name: "Sótano de las Golondrinas",
    adultCents: 90000,
    minAge: 3,
    minGroup: 2,
    maxGroup: 12,
    minStandard: 1,
    standardUnit: "8 años o más",
    childMinAge: 4,
    childMaxAge: 7,
    childUnit: "4 a 7 años",
    childCents: 45000,
    freeChildUnit: "3 años",
    freeChildMaxAge: 3,
    privateCents: 210000,
    privateAdditionalCents: 100000,
    insuranceCents: 8000,
    vallesTransfer,
    xilitlaTransfer,
  },
];

function priceAdventureTour(item) {
  const tour = adventureTours.find(tour => tour.id === item.productId);
  const { departure, quantity } = item;
  const childQuantity = item.childQuantity ?? 0;
  const freeChildQuantity = item.freeChildQuantity ?? 0;
  const standardQuantity = quantity - childQuantity - freeChildQuantity;
  if (!tour || item.kind !== "TOUR" || item.meal !== Boolean(tour.meal) || item.vehicle ||
      !["xilitla", "ciudad-valles"].includes(departure) ||
      !Number.isInteger(quantity) || quantity < tour.minGroup || quantity > tour.maxGroup ||
      !Number.isInteger(childQuantity) || childQuantity < 0 || (childQuantity && !tour.childUnit) ||
      !Number.isInteger(freeChildQuantity) || freeChildQuantity < 0 || (freeChildQuantity && !tour.freeChildUnit) ||
      standardQuantity < tour.minStandard) {
    throw new Error("INVALID_CART: Revisa la ciudad de salida, el tamaño del grupo y las edades seleccionadas.");
  }

  const rates = [{ quantity: standardQuantity, unit: tour.standardUnit, cents: tour.adultCents }];
  if (childQuantity) rates.push({ quantity: childQuantity, unit: tour.childUnit, cents: tour.childCents });
  if (freeChildQuantity) rates.push({ quantity: freeChildQuantity, unit: tour.freeChildUnit, cents: 0 });
  return {
    kind: "TOUR", productId: tour.id, name: tour.name, departure, quantity, meal: Boolean(tour.meal),
    minAge: tour.minAge, childQuantity, childMinAge: tour.childMinAge, childMaxAge: tour.childMaxAge,
    freeChildQuantity, freeChildMaxAge: tour.freeChildMaxAge,
    unitAmountCents: tour.adultCents,
    lineTotalCents: rates.reduce((sum, rate) => sum + rate.cents * rate.quantity, 0),
    rates,
    travelNote: departure === "ciudad-valles" && tour.vallesTransfer ? tour.vallesTransfer : tour.xilitlaTransfer,
  };
}

module.exports = { adventureTours, priceAdventureTour };
