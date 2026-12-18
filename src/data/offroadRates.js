const offroadVehicles = [
  { id: "u2p", name: "Unidad para 2 personas", capacity: "UTV, RZR o CAN-AM", image: "unidad-2-personas" },
  { id: "ranger570", name: "Ranger 570", capacity: "4 personas", image: "ranger-570" },
  { id: "maverickX3", name: "Maverick X3", capacity: "4 personas", image: "maverick-x3" },
  { id: "polarisProS", name: "Polaris Pro S", capacity: "4 personas", image: "polaris-pro-s" },
  { id: "defender", name: "Defender", capacity: "6 personas", image: "defender" },
  { id: "defenderFamiliar", name: "Defender familiar", capacity: "6 adultos + 2 niños", image: "defender-familiar" },
];

// Tarifas de los flyers de Xilitla 4x4, en MXN por vehículo.
const offroadRoutes = {
  nanacatli: {
    id: "5151d310-7705-4b0f-980e-63219fd942bc",
    name: "Ruta Nanacatli",
    rates: { u2p: 1600, ranger570: 1900, maverickX3: 2500, polarisProS: 3500, defender: 2200, defenderFamiliar: 2500 },
  },
  miradores: {
    id: "650dcf18-f688-4b73-bc54-a7c8fb965e28",
    name: "Ruta Miradores",
    rates: { u2p: 2600, ranger570: 2800, maverickX3: 3500, polarisProS: 4500, defender: 3000, defenderFamiliar: 3400 },
  },
  nacimiento: {
    id: "ea41bf8e-c08b-461d-b7a2-44f4ac471927",
    name: "Nacimiento Off Road",
    rates: { u2p: 3800, ranger570: 4500, maverickX3: 5500, polarisProS: 7000, defender: 5000, defenderFamiliar: 6000 },
  },
  trinidad: {
    id: "163f1e8a-30fe-4f64-a9ce-3a4b13c7869a",
    name: "Ruta Trinidad",
    rates: { u2p: 3800, ranger570: 4500, maverickX3: 5500, polarisProS: 7000, defender: 5000, defenderFamiliar: 6000 },
  },
};

const surrealistaRouteId = "ad72db1b-738d-4fe3-8cf0-1cab3fd5bb1a";

module.exports = { offroadRoutes, offroadVehicles, surrealistaRouteId };
