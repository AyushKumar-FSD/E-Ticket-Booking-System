import { useEffect, useState } from "react";
import { getSeats } from "../services/api";

function Seats({ setPage, selectedSeats, setSelectedSeats, transportId, travelDate }) {
  const [seats, setSeats] = useState([]);

  useEffect(() => {
    const id = transportId || 1;
    getSeats(id, travelDate).then((res) => setSeats(res.data));
  }, [transportId, travelDate]);

  const toggleSeat = (seat) => {
    if (seat.status === "booked") return;
    setSelectedSeats((prev) =>
      prev.includes(seat.seat_number)
        ? prev.filter((s) => s !== seat.seat_number)
        : [...prev, seat.seat_number]
    );
  };

  const getSeatClass = (seat) => {
    if (seat.status === "booked") return "seat booked";
    if (selectedSeats.includes(seat.seat_number)) return "seat selected";
    return "seat";
  };

  return (
    <div className="seats-page">
      <h2>Select Your Seats</h2>
      <p style={{ color: "var(--text-muted)", fontSize: 14, marginTop: 6 }}>
        {selectedSeats.length > 0
          ? `${selectedSeats.length} seat${selectedSeats.length > 1 ? "s" : ""} selected: ${selectedSeats.join(", ")}`
          : "Tap a seat to select it"}
      </p>

      {/* Legend */}
      <div className="seats-legend">
        <div className="legend-item">
          <div className="legend-dot available" />
          <span>Available</span>
        </div>
        <div className="legend-item">
          <div className="legend-dot booked" />
          <span>Booked</span>
        </div>
        <div className="legend-item">
          <div className="legend-dot selected" />
          <span>Selected</span>
        </div>
      </div>

      {/* Seat Grid */}
      <div className="seat-grid">
        {seats.map((s) => (
          <div
            key={s.id}
            className={getSeatClass(s)}
            onClick={() => toggleSeat(s)}
            title={s.status === "booked" ? "Already booked" : `Seat ${s.seat_number}`}
          >
            {s.seat_number}
          </div>
        ))}
      </div>

      {/* Actions */}
      <div style={{ display: "flex", gap: 12 }}>
        <button className="btn-outline" onClick={() => setPage("results")}>
          ← Back
        </button>
        <button
          className="btn-primary"
          style={{ flex: 1 }}
          disabled={selectedSeats.length === 0}
          onClick={() => setPage("summary")}
        >
          Continue →
        </button>
      </div>
    </div>
  );
}

export default Seats;