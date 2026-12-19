// Server Initialization
const express = require("express");
const cors = require("cors");
const bcrypt = require("bcrypt");
const db = require("./db");

const app = express();
app.use(cors());
app.use(express.json());

// ── SIGNUP ───────────────────────────────────────────────────
app.post("/signup", async (req, res) => {
  const { name, email, password } = req.body;

  if (!name || !email || !password) {
    return res.json({ success: false, message: "All fields are required." });
  }

  try {
    const hash = await bcrypt.hash(password, 10);
    db.run(
      "INSERT INTO users (name, email, password) VALUES (?, ?, ?)",
      [name, email, hash],
      function (err) {
        if (err) {
          return res.json({ success: false, message: "Email already registered." });
        }
        res.json({ success: true, message: "Signup successful.", userId: this.lastID });
      }
    );
  } catch (e) {
    res.json({ success: false, message: "Server error." });
  }
});

// ── LOGIN ────────────────────────────────────────────────────
app.post("/login", (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.json({ success: false, message: "Email and password are required." });
  }

  db.get("SELECT * FROM users WHERE email=?", [email], async (err, user) => {
    if (err || !user) {
      return res.json({ success: false, message: "No account found with this email." });
    }

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) {
      return res.json({ success: false, message: "Incorrect password." });
    }

    res.json({
      success: true,
      message: "Login successful.",
      user: { id: user.id, name: user.name, email: user.email },
    });
  });
});

// ── SEARCH TRANSPORT (trains & flights only, optional type filter) ──
app.get("/search", (req, res) => {
  const { source, destination, type } = req.query;

  let query = "SELECT * FROM transport WHERE LOWER(source)=LOWER(?) AND LOWER(destination)=LOWER(?)";
  const params = [source, destination];

  if (type && type !== "all") {
    query += " AND LOWER(type)=LOWER(?)";
    params.push(type);
  }

  // Restrict to trains and flights only — never return buses
  query += " AND type IN ('train', 'flight')";

  db.all(query, params, (err, rows) => {
    if (err) return res.json([]);
    res.json(rows);
  });
});

// ── GET SEATS (Dynamic based on date) ────────────────────────
app.get("/seats/:id", (req, res) => {
  const transportId = req.params.id;
  const { date } = req.query;

  // First, get all physical seats for this transport
  db.all("SELECT * FROM seats WHERE transport_id=? ORDER BY seat_number", [transportId], (err, allSeats) => {
    if (err) return res.json([]);

    // If no date provided, just return seats (shouldn't happen with updated frontend)
    if (!date) return res.json(allSeats);

    // Find all bookings for this transport ON this specific date
    db.all("SELECT seats FROM bookings WHERE transport_id=? AND travel_date=?", [transportId, date], (err, bookings) => {
      if (err) return res.json(allSeats);

      // Extract all booked seat numbers into a flat array
      const bookedSeatNumbers = bookings.map(b => b.seats.split(",")).flat();

      // Dynamically override status
      const dynamicallyCalculatedSeats = allSeats.map(seat => {
        return {
          ...seat,
          status: bookedSeatNumbers.includes(seat.seat_number) ? "booked" : "available"
        };
      });

      res.json(dynamicallyCalculatedSeats);
    });
  });
});

// ── BOOK TICKETS ─────────────────────────────────────────────
app.post("/book", (req, res) => {
  const { user_id, transport_id, seats, travel_date } = req.body;

  if (!user_id || !transport_id || !seats || seats.length === 0 || !travel_date) {
    return res.json({ success: false, message: "Invalid booking data." });
  }

  // Insert into bookings WITH travel_date. No need to update 'seats' table.
  db.run(
    "INSERT INTO bookings (user_id, transport_id, seats, travel_date) VALUES (?, ?, ?, ?)",
    [user_id, transport_id, seats.join(","), travel_date],
    function (err) {
      if (err) return res.json({ success: false, message: "Booking failed." });
      res.json({ success: true, message: "Booking successful.", bookingId: this.lastID });
    }
  );
});

// ── GET BOOKINGS BY USER ─────────────────────────────────────
app.get("/bookings/:user_id", (req, res) => {
  db.all(
    `SELECT b.id, b.seats, b.travel_date, b.booked_at,
            t.name, t.type, t.source, t.destination, t.price, t.departure_time, t.duration
     FROM bookings b
     JOIN transport t ON b.transport_id = t.id
     WHERE b.user_id=?
     ORDER BY b.id DESC`,
    [req.params.user_id],
    (err, rows) => {
      if (err) return res.json([]);
      res.json(rows);
    }
  );
});

// ── CANCEL BOOKING ───────────────────────────────────────────
app.post("/cancel", (req, res) => {
  const { booking_id } = req.body;

  db.get("SELECT * FROM bookings WHERE id=?", [booking_id], (err, booking) => {
    if (err || !booking) {
      return res.json({ success: false, message: "Booking not found." });
    }

    // Delete booking. No need to update 'seats' table.
    db.run("DELETE FROM bookings WHERE id=?", [booking_id], (e1) => {
      if (e1) return res.json({ success: false, message: "Cancel failed." });
      res.json({ success: true, message: "Booking cancelled." });
    });
  });
});

// ── START SERVER ─────────────────────────────────────────────
const PORT = process.env.PORT || 5000; // Render injects PORT
app.listen(PORT, () => {
  console.log("✅ Server running on port " + PORT);
});