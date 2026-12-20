const sqlite3 = require("sqlite3").verbose();

const db = new sqlite3.Database("./database.db");

db.serialize(() => {
  // ── TABLES ──────────────────────────────────────────────
  db.run(`CREATE TABLE IF NOT EXISTS users (
    id       INTEGER PRIMARY KEY AUTOINCREMENT,
    name     TEXT,
    email    TEXT UNIQUE,
    password TEXT
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS transport (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    type           TEXT,
    name           TEXT,
    source         TEXT,
    destination    TEXT,
    price          INTEGER,
    departure_time TEXT,
    duration       TEXT
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS seats (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    transport_id INTEGER,
    seat_number  TEXT,
    status       TEXT DEFAULT 'available'
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS bookings (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id      INTEGER,
    transport_id INTEGER,
    seats        TEXT,
    travel_date  TEXT,
    booked_at    TEXT DEFAULT (datetime('now'))
  )`);

  // ── SEED TRANSPORT (trains + flights only) ───────────────
  db.get("SELECT COUNT(*) as count FROM transport", (err, row) => {
    if (row && row.count === 0) {

      const transports = [
        // TRAINS
        { type: "train", name: "Rajdhani Express", source: "Delhi",     destination: "Mumbai",    price: 1850, dep: "06:00 AM", dur: "16h 35m" },
        { type: "train", name: "Shatabdi Express", source: "Chennai",   destination: "Bangalore", price: 920,  dep: "06:00 AM", dur: "5h 00m"  },
        { type: "train", name: "Duronto Express",  source: "Kolkata",   destination: "Delhi",     price: 1950, dep: "08:00 PM", dur: "17h 30m" },
        { type: "train", name: "Garib Rath",       source: "Mumbai",    destination: "Delhi",     price: 880,  dep: "05:30 PM", dur: "18h 00m" },
        { type: "train", name: "Vande Bharat",     source: "Delhi",     destination: "Varanasi",  price: 1500, dep: "06:00 AM", dur: "8h 00m"  },
        { type: "train", name: "Coromandel Exp",   source: "Kolkata",   destination: "Chennai",   price: 1200, dep: "03:20 PM", dur: "27h 15m" },
        { type: "train", name: "Konkan Kanya",     source: "Mumbai",    destination: "Goa",       price: 750,  dep: "11:05 PM", dur: "13h 25m" },
        { type: "train", name: "Tejas Express",    source: "Ahmedabad", destination: "Mumbai",    price: 1300, dep: "06:40 AM", dur: "6h 20m"  },
        { type: "train", name: "Pune Shatabdi",    source: "Pune",      destination: "Hyderabad", price: 1100, dep: "05:50 AM", dur: "9h 10m"  },
        { type: "train", name: "Double Decker",    source: "Jaipur",    destination: "Delhi",     price: 650,  dep: "06:00 AM", dur: "4h 30m"  },
        { type: "train", name: "Vande Bharat",     source: "Mysore",    destination: "Chennai",   price: 1400, dep: "01:05 PM", dur: "6h 25m"  },
        
        // FLIGHTS
        { type: "flight", name: "IndiGo 6E-201",   source: "Delhi",     destination: "Mumbai",    price: 4500, dep: "07:30 AM", dur: "2h 10m" },
        { type: "flight", name: "Air India AI-102",source: "Mumbai",    destination: "Chennai",   price: 5200, dep: "10:15 AM", dur: "2h 05m" },
        { type: "flight", name: "SpiceJet SG-301", source: "Bangalore", destination: "Delhi",     price: 4800, dep: "12:00 PM", dur: "2h 40m" },
        { type: "flight", name: "IndiGo 6E-404",   source: "Kolkata",   destination: "Mumbai",    price: 5600, dep: "09:00 AM", dur: "2h 50m" },
        { type: "flight", name: "Air India AI-503",source: "Chennai",   destination: "Delhi",     price: 5100, dep: "03:45 PM", dur: "2h 45m" },
        { type: "flight", name: "Vistara UK-993",  source: "Delhi",     destination: "Pune",      price: 5800, dep: "05:30 PM", dur: "2h 15m" },
        { type: "flight", name: "Akasa Air QP-112",source: "Ahmedabad", destination: "Bangalore", price: 4200, dep: "08:20 AM", dur: "2h 10m" },
        { type: "flight", name: "IndiGo 6E-812",   source: "Hyderabad", destination: "Kolkata",   price: 4600, dep: "11:10 AM", dur: "2h 00m" },
        { type: "flight", name: "Air India AI-220",source: "Goa",       destination: "Delhi",     price: 6100, dep: "02:15 PM", dur: "2h 35m" },
        { type: "flight", name: "Vistara UK-880",  source: "Mumbai",    destination: "Hyderabad", price: 4900, dep: "06:00 PM", dur: "1h 30m" },
        { type: "flight", name: "SpiceJet SG-555", source: "Kochi",     destination: "Bangalore", price: 3500, dep: "09:45 AM", dur: "1h 10m" },
      ];

      const stmt = db.prepare(
        `INSERT INTO transport (type, name, source, destination, price, departure_time, duration)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      );

      transports.forEach((t, idx) => {
        stmt.run(t.type, t.name, t.source, t.destination, t.price, t.dep, t.dur, function () {
          const transportId = this.lastID;

          // Seed seats: trains get coach-style (1A-5E = 25 seats), flights get row-style (1A-5F = 30)
          const seatRows  = t.type === "train" ? 8  : 6;
          const seatCols  = t.type === "train" ? ["A","B","C","D","E"] : ["A","B","C","D","E","F"];
          const seatStmt  = db.prepare(
            "INSERT INTO seats (transport_id, seat_number, status) VALUES (?, ?, 'available')"
          );
          for (let r = 1; r <= seatRows; r++) {
            seatCols.forEach(col => seatStmt.run(transportId, `${r}${col}`));
          }
          seatStmt.finalize();
        });
      });

      stmt.finalize();
      console.log("✅ Seeded transport data (trains + flights)");
    }
  });
});

module.exports = db;