import { useState } from "react";
import { bookTickets } from "../services/api";
import { sendEmail } from "../services/email";
import { generateTicketPDF } from "../services/pdf";

function Summary({ selectedSeats, setPage, transportId, selectedTransport, userId, travelDate }) {
  const [loading, setLoading] = useState(false);
  const [booked, setBooked]   = useState(false);

  const pricePerSeat = selectedTransport?.price || 0;
  const total        = selectedSeats.length * pricePerSeat;
  
  const rawUser = localStorage.getItem("user");
  const userObj = rawUser ? JSON.parse(rawUser) : null;

  const handleBook = async () => {
    if (!userId) {
      alert("Please log in to book tickets.");
      setPage("login");
      return;
    }
    if (selectedSeats.length === 0) {
      alert("No seats selected.");
      return;
    }

    setLoading(true);
    try {
      const res = await bookTickets({
        user_id:      userId,
        transport_id: transportId,
        seats:        selectedSeats,
        travel_date:  travelDate
      });

      if (res.data.success) {
        setBooked(true);

        // Send Email Confirmation
        if (userObj?.email) {
          const userName = userObj.name || "User";
          const emailMessage = `
            Your booking is confirmed!
            
            Service: ${selectedTransport?.name}
            Route: ${selectedTransport?.source} to ${selectedTransport?.destination}
            Travel Date: ${travelDate}
            Departure: ${selectedTransport?.departure_time}
            Seats: ${selectedSeats.join(", ")}
            Total Paid: Rs. ${total}
            
            Log in to your BookMyTicket dashboard to download your PDF ticket.
            Have a safe journey!
          `;
          sendEmail(userName, userObj.email, emailMessage)
            .then(() => console.log("Booking email sent successfully"))
            .catch(console.error);
        }

      } else {
        alert("Booking failed: " + (res.data.message || "Unknown error."));
      }
    } catch {
      alert("Could not connect to server. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadPDF = () => {
    generateTicketPDF({
      userName: userObj?.name,
      userEmail: userObj?.email,
      serviceName: selectedTransport?.name,
      type: selectedTransport?.type,
      source: selectedTransport?.source,
      destination: selectedTransport?.destination,
      travelDate: travelDate,
      departure: selectedTransport?.departure_time,
      duration: selectedTransport?.duration,
      seats: selectedSeats,
      totalPrice: total
    });
  };

  if (booked) {
    return (
      <div className="summary-page" style={{ textAlign: "center" }}>
        <div className="summary-card" style={{ padding: "40px 20px" }}>
          <div style={{ fontSize: 60, marginBottom: 16 }}>🎉</div>
          <h2>Booking Confirmed!</h2>
          <p style={{ color: "var(--text-muted)", marginTop: 8, marginBottom: 32 }}>
            Your ticket details have been sent to your email.
          </p>

          <button className="btn-primary btn-lg" style={{ width: "100%", marginBottom: 16 }} onClick={handleDownloadPDF}>
            ⬇️ Download Ticket PDF
          </button>
          
          <button className="btn-outline btn-lg" style={{ width: "100%" }} onClick={() => setPage("dashboard")}>
            Go to My Bookings
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="summary-page">
      <h2 style={{ marginBottom: 24 }}>Booking Summary</h2>

      <div className="summary-card">
        {/* Header */}
        <div className="summary-header">
          <h2>🎫 Your Ticket</h2>
          <p>Review your details before confirming</p>
        </div>

        {/* Body */}
        <div className="summary-body">
          {selectedTransport?.name && (
            <div className="summary-row">
              <span className="label">Service</span>
              <span className="value">{selectedTransport.name}</span>
            </div>
          )}

          {selectedTransport && (
            <div className="summary-row">
              <span className="label">Route</span>
              <span className="value">
                {selectedTransport.source} → {selectedTransport.destination}
              </span>
            </div>
          )}

          {travelDate && (
            <div className="summary-row">
              <span className="label">Travel Date</span>
              <span className="value">{travelDate}</span>
            </div>
          )}

          {selectedTransport && (
            <div className="summary-row">
              <span className="label">Type</span>
              <span className="value" style={{ textTransform: "capitalize" }}>
                {selectedTransport.type === "train" ? "🚂 Train" : "✈️ Flight"}
              </span>
            </div>
          )}

          {selectedTransport?.departure_time && (
            <div className="summary-row">
              <span className="label">Departure</span>
              <span className="value">{selectedTransport.departure_time}</span>
            </div>
          )}

          {selectedTransport?.duration && (
            <div className="summary-row">
              <span className="label">Duration</span>
              <span className="value">{selectedTransport.duration}</span>
            </div>
          )}

          <div className="summary-row">
            <span className="label">Selected Seats</span>
            <span className="value">
              {selectedSeats.length > 0 ? selectedSeats.join(", ") : "None"}
            </span>
          </div>

          <div className="summary-row">
            <span className="label">Seat Count</span>
            <span className="value">{selectedSeats.length}</span>
          </div>

          <div className="summary-row">
            <span className="label">Price per Seat</span>
            <span className="value">₹{pricePerSeat.toLocaleString("en-IN")}</span>
          </div>
        </div>

        {/* Total */}
        <div className="summary-total">
          <span className="label">Total Amount</span>
          <span className="value">₹{total.toLocaleString("en-IN")}</span>
        </div>
      </div>

      {/* Actions */}
      <div style={{ display: "flex", gap: 12 }}>
        <button className="btn-outline" onClick={() => setPage("seats")}>
          ← Change Seats
        </button>
        <button
          className="btn-primary btn-lg"
          style={{ flex: 1 }}
          onClick={handleBook}
          disabled={loading || selectedSeats.length === 0}
        >
          {loading ? "Confirming…" : "✅  Confirm Booking"}
        </button>
      </div>

      {!userId && (
        <p style={{ textAlign: "center", marginTop: 14, fontSize: 13, color: "#f87171" }}>
          ⚠️ You must be logged in to confirm a booking.{" "}
          <button
            style={{ background: "none", border: "none", color: "var(--primary)", cursor: "pointer", fontSize: 13, fontWeight: 600 }}
            onClick={() => setPage("login")}
          >
            Log in
          </button>
        </p>
      )}
    </div>
  );
}

export default Summary;