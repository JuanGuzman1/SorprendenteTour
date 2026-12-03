export const dataTourFormat = (data, place) => {
  return {
    id: data.id,
    departure: place,
    name: data.name,
    price: place === "xilitla" ? data.pppXilitla : data.pppValles,
  };
};
