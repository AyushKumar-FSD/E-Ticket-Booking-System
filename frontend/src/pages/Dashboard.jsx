import { useEffect, useState } from "react";
import { getUserBookings, cancelBooking } from "../services/api";
import { generateTicketPDF, generateCancellationPDF } from "../services/pdf";
import { sendEmail } from "../services/email";

function Dashboard() {
  const rawUser  = localStorage.getItem("user");
  const userObj  = rawUser ? JSON.parse(rawUser) : null;
  const role     = localStorage.getItem("role");

  const displayName = role === "admin" ? "Admin" : (userObj?.name || userObj?.email?.split("@")[0] || "User");
  const initial     = displayName.charAt(0).toUpperCase();

  const [bookings, setBookings] = useState([]);
  const [loading, setLoading]   = useState(true);

  useEffect(() => {
    if (role === "admin" || !userObj?.id) {
      setLoading(false);
      return;
    }
    getUserBookings(userObj.id)
      .then((res) => setBookings(res.data))
      .catch(() => setBookings([]))
      .finally(() => setLoading(false));
  }, []);

  const getTypeIcon = (type) => {
    if (!type) return "🎫";
    const t = type.toLowerCase();
    if (t.includes("train")) return "🚂";
    if (t.includes("flight")) return "✈️";
    return "🎫";
  };

  const handleCancel = async (booking) => {
    if (!window.confirm("Are you sure you want to cancel this booking?")) return;
    try {
      const res = await cancelBooking({ booking_id: booking.id });
      if (res.data.success) {
        
        // Generate PDF receipt immediately before removing from state
        generateCancellationPDF(booking);
        
        // Send email confirmation
        if (userObj?.email) {
          const userName = userObj.name || "User";
          const refundAmount = booking.price * booking.seats.split(",").length;
          const emailMsg = `
            Your booking has been cancelled.
            
            Service: ${booking.name} (${booking.source} to ${booking.destination})
            Travel Date: ${booking.travel_date}
            Seats Cancelled: ${booking.seats}
            Refund Initiated: Rs. ${refundAmount}
            
            A cancellation receipt has been generated. Refunds are processed within 3-5 business days.
          `;
          sendEmail(userName, userObj.email, emailMsg)
            .then(() => console.log("Cancellation email sent successfully"))
            .catch(console.error);
        }

        setBookings((prev) => prev.filter((b) => b.id !== booking.id));
        alert("Booking cancelled. A receipt has been downloaded and an email sent.");
      } else {
        alert("Cancel failed: " + res.data.message);
      }
    } catch {
      alert("Could not cancel booking. Please try again.");
    }
  };

  const handleDownloadTicket = (b) => {
    generateTicketPDF({
      userName: userObj?.name,
      userEmail: userObj?.email,
      serviceName: b.name,
      type: b.type,
      source: b.source,
      destination: b.destination,
      travelDate: b.travel_date,
      departure: b.departure_time,
      duration: b.duration,
      seats: b.seats.split(","),
      totalPrice: b.price * b.seats.split(",").length
    });
  };

  const handleLogout = () => {
    localStorage.clear();
    window.location.reload();
  };

  return (
    <div className="dashboard-page">
      {/* Header */}
      <div className="dashboard-header">
        <div className="dashboard-welcome">
          <div className="dashboard-avatar">{initial}</div>
          <div>
            <h2>{role === "admin" ? "👑 " : ""}Welcome, {displayName}</h2>
            <p style={{ color: "var(--text-muted)", fontSize: 14, marginTop: 3 }}>
              {role === "admin" ? "Administrator panel" : `${userObj?.email || ""}`}
            </p>
          </div>
        </div>
        <button className="btn-danger" onClick={handleLogout}>Logout</button>
      </div>

      {/* Bookings */}
      <p className="section-title">📋 &nbsp; My Bookings</p>

      {loading ? (
        <div style={{ textAlign: "center", padding: 60, color: "var(--text-muted)" }}>
          Loading bookings…
        </div>
      ) : bookings.length > 0 ? (
        bookings.map((b) => (
          <div key={b.id} className="dashboard-card">
            <div className="booking-icon">{getTypeIcon(b.type)}</div>

            <div className="booking-info">
              <div className="booking-route">
                {b.source} → {b.destination}
              </div>
              <div className="booking-meta">
                {b.name} &nbsp;·&nbsp; Seats: {b.seats}
              </div>
              <div className="booking-meta">
                Travel Date: {b.travel_date} &nbsp;·&nbsp; Departs at {b.departure_time}
              </div>
              <div className="booking-meta" style={{ marginTop: 2, fontSize: 12, opacity: 0.7 }}>
                Booked: {new Date(b.booked_at).toLocaleDateString("en-IN", {
                  day: "numeric", month: "short", year: "numeric"
                })}
              </div>
            </div>

            <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 8 }}>
              <div className="booking-price">₹{b.price * b.seats.split(",").length}</div>
              <div style={{ display: "flex", gap: 8 }}>
                <button
                  className="btn-outline"
                  style={{ fontSize: 12, padding: "5px 12px" }}
                  onClick={() => handleDownloadTicket(b)}
                  title="Download Ticket PDF"
                >
                  ⬇️ Ticket
                </button>
                <button
                  className="btn-danger"
                  style={{ fontSize: 12, padding: "5px 12px" }}
                  onClick={() => handleCancel(b)}
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        ))
      ) : (
        <div className="no-results">
          <div className="no-results-icon">🎫</div>
          <h3 style={{ marginBottom: 8 }}>No bookings yet</h3>
          <p style={{ color: "var(--text-muted)", fontSize: 14 }}>
            Search for trains or flights to get started.
          </p>
        </div>
      )}
    </div>
  );
}

export default Dashboard;