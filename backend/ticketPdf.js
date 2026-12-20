// Builds the ticket PDF on the server so it can be attached to the booking email.
// Keep the layout in sync with frontend/src/services/pdf.js (generateTicketPDF).
const { jsPDF } = require("jspdf");
const mod = require("jspdf-autotable");
const autoTable = mod.default || mod.autoTable;

function ticketPdfBase64(t) {
  const doc = new jsPDF();

  doc.setFont("helvetica", "bold");
  doc.setFontSize(22);
  doc.setTextColor(108, 99, 255);
  doc.text("BookMyTicket", 14, 22);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(14);
  doc.setTextColor(40, 40, 40);
  doc.text("E-Ticket Booking Confirmation", 14, 32);

  doc.setFontSize(10);
  doc.setTextColor(100, 100, 100);
  doc.text(`Booking Date: ${new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}`, 14, 40);
  doc.text(`Booking ID: BMT-${t.bookingId}`, 14, 46);

  doc.setDrawColor(200, 200, 200);
  doc.line(14, 50, 196, 50);

  autoTable(doc, {
    startY: 56,
    theme: "grid",
    headStyles: { fillColor: [108, 99, 255] },
    body: [
      ["Passenger Name", t.userName || "Guest"],
      ["Email", t.userEmail || "N/A"],
      ["Service", t.serviceName || "N/A"],
      ["Type", (t.type || "N/A").toUpperCase()],
      ["Route", `${t.source} to ${t.destination}`],
      ["Travel Date", t.travelDate || "N/A"],
      ["Departure", t.departure || "N/A"],
      ["Duration", t.duration || "N/A"],
      ["Selected Seats", t.seats.join(", ")],
      ["Seat Count", String(t.seats.length)],
      ["Total Amount Paid", `Rs. ${t.totalPrice.toLocaleString("en-IN")}`],
    ],
  });

  const y = doc.lastAutoTable.finalY || 150;
  doc.setFontSize(10);
  doc.setTextColor(150, 150, 150);
  doc.text("This is an electronically generated ticket. Have a safe journey!", 14, y + 15);

  return Buffer.from(doc.output("arraybuffer")).toString("base64");
}

module.exports = { ticketPdfBase64 };
