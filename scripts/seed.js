// Jeu de démonstration, relançable : vide les collections puis réinsère.
// Usage : docker compose exec mongo mongosh bornes /scripts/seed.js
db.reservations.deleteMany({});
db.stations.deleteMany({});

// Les dates partent du jour du chargement : la démonstration a toujours des créneaux à venir.
// at(1, "08:00") : demain à 08:00 UTC.
const today = new Date().toISOString().slice(0, 10);
const at = (days, time) => {
  const date = new Date(`${today}T${time}:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date;
};
const createdAt = at(-7, "09:00");

const stations = [
  { code: "PAR-001", name: "Parking Bercy", address: "12 rue de Bercy", city: "Paris", connectorType: "TYPE2", powerKw: 22, maxDurationMinutes: 240, inService: true, createdAt },
  { code: "PAR-002", name: "Gare de Lyon rapide", address: "20 boulevard Diderot", city: "Paris", connectorType: "CCS", powerKw: 150, maxDurationMinutes: 60, inService: true, createdAt },
  { code: "LYO-001", name: "Part-Dieu", address: "5 place Béraudier", city: "Lyon", connectorType: "CCS", powerKw: 50, maxDurationMinutes: 120, inService: true, createdAt },
  { code: "NEV-001", name: "Centre-ville Nevers", address: "1 place Carnot", city: "Nevers", connectorType: "CHADEMO", powerKw: 50, maxDurationMinutes: 90, inService: false, createdAt },
].map((station) => ({ _id: new ObjectId(), ...station }));

db.stations.insertMany(stations);

const reservation = (station, driverName, vehiclePlate, requestedEnergyKwh, day, start, end, cancelled) => ({
  stationId: station._id,
  driverName,
  vehiclePlate,
  vehicleConnectorType: station.connectorType,
  requestedEnergyKwh,
  start: at(day, start),
  end: at(day, end),
  status: cancelled ? "cancelled" : "confirmed",
  createdAt,
  cancelledAt: cancelled ? at(-1, "10:00") : null,
});

const [bercy, lyonGare, partDieu, nevers] = stations;

db.reservations.insertMany([
  reservation(bercy, "Alice Martin", "AA-123-AA", 30, 1, "08:00", "10:00"),
  reservation(bercy, "Bilal Haddad", "BB-234-BB", 20, 1, "10:30", "11:30"),
  reservation(bercy, "Chloé Petit", "CC-345-CC", 40, 2, "14:00", "16:00"),
  reservation(lyonGare, "David Nguyen", "DD-456-DD", 45, 1, "09:00", "09:30"),
  reservation(lyonGare, "Emma Leroy", "EE-567-EE", 60, 1, "09:30", "10:00"), // bord à bord avec la précédente
  reservation(lyonGare, "Farid Benali", "FF-678-FF", 35, 3, "18:00", "18:30", true),
  reservation(partDieu, "Gaëlle Morel", "GG-789-GG", 25, 1, "12:00", "13:00"),
  reservation(partDieu, "Hugo Roux", "HH-890-HH", 30, 2, "07:30", "08:30"),
  reservation(partDieu, "Inès Faure", "II-901-II", 15, 4, "17:00", "17:30"),
  reservation(nevers, "Jules Blanc", "JJ-012-JJ", 20, 5, "11:00", "12:00", true),
]);

print(`Données chargées : ${db.stations.countDocuments()} bornes, ${db.reservations.countDocuments()} réservations`);
