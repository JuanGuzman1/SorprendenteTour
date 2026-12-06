const grutaDeXilo = {
  id: "gruta-de-xilo",
  name: "Gruta de Xilo",
  minAge: 8,
  childMaxAge: 10,
  minGroup: 2,
  maxGroup: 8,
  minStandard: 1,
  adultCents: 90000,
  childCents: 63000,
  standardUnit: "11 años o más",
  childUnit: "8 a 10 años",
  privateCents: 115000,
  vallesTransfer: "El traslado desde Ciudad Valles se cotiza aparte. También puedes llegar a Xilitla por tu cuenta.",
};

function priceGrutaDeXilo(item) {
  const { quantity, departure, childQuantity = 0 } = item;
  const children = childQuantity ?? 0;
  if (item.kind !== "TOUR" || item.meal !== false || item.vehicle ||
      !["xilitla", "ciudad-valles"].includes(departure) ||
      !Number.isInteger(quantity) || quantity < grutaDeXilo.minGroup || quantity > grutaDeXilo.maxGroup ||
      !Number.isInteger(children) || children < 0 || quantity - children < grutaDeXilo.minStandard) {
    throw new Error("INVALID_CART: Para la Gruta de Xilo elige de 2 a 8 personas, con al menos una de 11 años o más.");
  }
  const standard = quantity - children;
  return {
    kind: "TOUR", productId: grutaDeXilo.id, name: grutaDeXilo.name, departure, quantity, meal: false,
    childQuantity: children,
    minAge: grutaDeXilo.minAge,
    childMaxAge: grutaDeXilo.childMaxAge,
    unitAmountCents: grutaDeXilo.adultCents,
    lineTotalCents: standard * grutaDeXilo.adultCents + children * grutaDeXilo.childCents,
    rates: [
      { quantity: standard, unit: grutaDeXilo.standardUnit, cents: grutaDeXilo.adultCents },
      ...(children ? [{ quantity: children, unit: grutaDeXilo.childUnit, cents: grutaDeXilo.childCents }] : []),
    ],
    travelNote: departure === "ciudad-valles" ? grutaDeXilo.vallesTransfer : "Incluye traslado redondo desde tu hospedaje en Xilitla.",
  };
}

module.exports = { grutaDeXilo, priceGrutaDeXilo };
