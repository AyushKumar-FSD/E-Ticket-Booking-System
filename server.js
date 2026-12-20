// Server Initialization
const express = require("express");
const cors = require("cors");
const bcrypt = require("bcrypt");
const crypto = require("crypto");
const db = require("./db");
const { sendMail } = require("./mailer");

const app = express();
app.use(cors());
app.use(express.json());

// ── OTP (kept in memory; cleared when the server restarts) ───
const OTP_TTL_MS = 5 * 60 * 1000;
const OTP_RESEND_MS = 60 * 1000;
const otps = new Map(); // email -> { code, expires, sentAt, tries }
const norm = (e) => String(e || "").trim().toLowerCase();

app.post("/send-otp", (req, res) => {
  const { name, email } = req.body;
  const key = norm(email);
  if (!name || !key || !/^\S+@\S+\.\S+$/.test(key)) {
    return res.json({ success: false, message: "Enter a valid name and email." });
  }

  const old = otps.get(key);
  if (old && Date.now() - old.sentAt < OTP_RESEND_MS) {
    const wait = Math.ceil((OTP_RESEND_MS - (Date.now() - old.sentAt)) / 1000);
    return res.json({ success: false, message: `Please wait ${wait}s before requesting another OTP.` });
  }

  db.get("SELECT id FROM users WHERE email=?", [email], async (err, user) => {
    if (user) return res.json({ success: false, message: "Email already registered." });

    for (const [k, v] of otps) if (v.expires < Date.now()) otps.delete(k); // sweep old ones
    const code = String(crypto.randomInt(100000, 1000000));
    try {
      await sendMail(email, "Your BookMyTicket OTP",
        `Hi ${name},\n\nYour OTP for BookMyTicket is: ${code}\nValid for 5 minutes.\n\nIf you didn't request this, ignore this email.`);
      otps.set(key, { code, expires: Date.now() + OTP_TTL_MS, sentAt: Date.now(), tries: 0 });
      res.json({ success: true, message: "OTP sent." });
    } catch (e) {
      console.error("send-otp failed:", e.message);
      res.json({ success: false, message: "Could not send OTP email. Please try again." });
    }
  });
});

// ── SIGNUP (requires a valid OTP) ────────────────────────────
app.post("/signup", async (req, res) => {
  const { name, email, password, otp } = req.body;

  if (!name || !email || !password || !otp) {
    return res.json({ success: false, message: "All fields are required." });
  }

  const key = norm(email);
  const entry = otps.get(key);
  if (!entry || entry.expires < Date.now()) {
    return res.json({ success: false, message: "OTP expired. Please request a new one." });
  }
  if (entry.tries >= 5) {
    otps.delete(key);
    return res.json({ success: false, message: "Too many wrong attempts. Request a new OTP." });
  }
  if (String(otp).trim() !== entry.code) {
    entry.tries++;
    return res.json({ success: false, message: "Invalid OTP. Please try again." });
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
        otps.delete(key);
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
      const bookingId = this.lastID;
      res.json({ success: true, message: "Booking successful.", bookingId });

      // Confirmation email (best effort; never blocks the booking)
      db.get(
        `SELECT u.name AS uname, u.email, t.name, t.source, t.destination, t.departure_time, t.price
         FROM users u, transport t WHERE u.id=? AND t.id=?`,
        [user_id, transport_id],
        (e, r) => {
          if (e || !r) return;
          sendMail(r.email, "Your booking is confirmed",
            `Hi ${r.uname},\n\nYour booking is confirmed!\n\nService: ${r.name}\nRoute: ${r.source} to ${r.destination}\nTravel Date: ${travel_date}\nDeparture: ${r.departure_time}\nSeats: ${seats.join(", ")}\nTotal Paid: Rs. ${r.price * seats.length}\n\nLog in to your BookMyTicket dashboard to download your PDF ticket.\nHave a safe journey!`
          ).catch((m) => console.error("booking email failed:", m.message));
        }
      );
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

  db.get(
    `SELECT b.*, u.name AS uname, u.email, t.name, t.source, t.destination, t.price
     FROM bookings b JOIN users u ON u.id=b.user_id JOIN transport t ON t.id=b.transport_id
     WHERE b.id=?`,
    [booking_id],
    (err, booking) => {
    if (err || !booking) {
      return res.json({ success: false, message: "Booking not found." });
    }

    // Delete booking. No need to update 'seats' table.
    db.run("DELETE FROM bookings WHERE id=?", [booking_id], (e1) => {
      if (e1) return res.json({ success: false, message: "Cancel failed." });
      res.json({ success: true, message: "Booking cancelled." });

      const refund = booking.price * booking.seats.split(",").length;
      sendMail(booking.email, "Your booking has been cancelled",
        `Hi ${booking.uname},\n\nYour booking has been cancelled.\n\nService: ${booking.name} (${booking.source} to ${booking.destination})\nTravel Date: ${booking.travel_date}\nSeats Cancelled: ${booking.seats}\nRefund Initiated: Rs. ${refund}\n\nRefunds are processed within 3-5 business days.`
      ).catch((m) => console.error("cancel email failed:", m.message));
    });
  });
});

// ── START SERVER ─────────────────────────────────────────────
const PORT = process.env.PORT || 5000; // Render injects PORT
app.listen(PORT, () => {
  console.log("✅ Server running on port " + PORT);
});