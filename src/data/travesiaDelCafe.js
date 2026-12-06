const travesiaDelCafe = {
  id: "travesia-del-cafe",
  name: "Travesía del Café",
  minGroup: 2,
  maxGroup: 12,
  minStandard: 2,
  childMaxAge: 3,
  adultCents: 90000,
  childCents: 0,
  standardUnit: "4 años o más",
  childUnit: "0 a 3 años",
  insuranceCents: 8000,
  xilitlaTransfer: "Incluye traslado redondo en RZR desde tu hospedaje en Xilitla.",
  vallesTransfer: "El traslado desde Ciudad Valles se cotiza aparte. También puedes llegar a Xilitla por tu cuenta.",
};

function priceTravesiaDelCafe(item) {
  const { quantity, departure } = item;
  const children = item.childQuantity ?? 0;
  const standard = quantity - children;
  if (item.kind !== "TOUR" || item.meal !== false || item.vehicle ||
      !["xilitla", "ciudad-valles"].includes(departure) ||
      !Number.isInteger(quantity) || quantity < travesiaDelCafe.minGroup || quantity > travesiaDelCafe.maxGroup ||
      !Number.isInteger(children) || children < 0 || standard < travesiaDelCafe.minStandard) {
    throw new Error("INVALID_CART: Para la Travesía del Café elige de 2 a 12 personas, con al menos dos de 4 años o más.");
  }
  return {
    kind: "TOUR", productId: travesiaDelCafe.id, name: travesiaDelCafe.name, departure, quantity, meal: false,
    childQuantity: children, childMaxAge: travesiaDelCafe.childMaxAge,
    unitAmountCents: travesiaDelCafe.adultCents,
    lineTotalCents: standard * travesiaDelCafe.adultCents,
    rates: [
      { quantity: standard, unit: travesiaDelCafe.standardUnit, cents: travesiaDelCafe.adultCents },
      ...(children ? [{ quantity: children, unit: travesiaDelCafe.childUnit, cents: travesiaDelCafe.childCents }] : []),
    ],
    travelNote: departure === "ciudad-valles" ? travesiaDelCafe.vallesTransfer : travesiaDelCafe.xilitlaTransfer,
  };
}

module.exports = { travesiaDelCafe, priceTravesiaDelCafe };
