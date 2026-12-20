import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

/**
 * Generate a PDF ticket for a successful booking.
 */
export const generateTicketPDF = (ticketData) => {
  const doc = new jsPDF();
  const title = "E-Ticket Booking Confirmation";

  // Header
  doc.setFont("helvetica", "bold");
  doc.setFontSize(22);
  doc.setTextColor(108, 99, 255); // Primary brand color
  doc.text("BookMyTicket", 14, 22);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(14);
  doc.setTextColor(40, 40, 40);
  doc.text(title, 14, 32);

  doc.setFontSize(10);
  doc.setTextColor(100, 100, 100);
  doc.text(`Booking Date: ${new Date().toLocaleString("en-IN")}`, 14, 40);
  doc.text(`Booking ID: BMT-${Math.floor(100000 + Math.random() * 900000)}`, 14, 46);

  // Divider
  doc.setDrawColor(200, 200, 200);
  doc.line(14, 50, 196, 50);

  // Ticket Details Table
  autoTable(doc, {
    startY: 56,
    theme: "grid",
    headStyles: { fillColor: [108, 99, 255] },
    body: [
      ["Passenger Name", ticketData.userName || "Guest"],
      ["Email", ticketData.userEmail || "N/A"],
      ["Service", ticketData.serviceName || "N/A"],
      ["Type", (ticketData.type || "N/A").toUpperCase()],
      ["Route", `${ticketData.source || ""} to ${ticketData.destination || ""}`],
      ["Travel Date", ticketData.travelDate || "N/A"],
      ["Departure", ticketData.departure || "N/A"],
      ["Duration", ticketData.duration || "N/A"],
      ["Selected Seats", (ticketData.seats || []).join(", ")],
      ["Seat Count", (ticketData.seats || []).length.toString()],
      ["Total Amount Paid", `Rs. ${(ticketData.totalPrice || 0).toLocaleString("en-IN")}`],
    ],
  });

  // Footer
  const finalY = doc.lastAutoTable.finalY || 150;
  doc.setFontSize(10);
  doc.setTextColor(150, 150, 150);
  doc.text("This is an electronically generated ticket. Have a safe journey!", 14, finalY + 15);
  doc.text("For support, contact support@bookmyticket.com", 14, finalY + 22);

  // Save PDF
  doc.save(`Ticket_${ticketData.source}_to_${ticketData.destination}.pdf`);
};

/**
 * Generate a PDF cancellation receipt.
 */
export const generateCancellationPDF = (bookingData) => {
  const doc = new jsPDF();
  const title = "Booking Cancellation Receipt";

  // Header
  doc.setFont("helvetica", "bold");
  doc.setFontSize(22);
  doc.setTextColor(239, 68, 68); // Danger color for cancellation
  doc.text("BookMyTicket", 14, 22);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(14);
  doc.setTextColor(40, 40, 40);
  doc.text(title, 14, 32);

  doc.setFontSize(10);
  doc.setTextColor(100, 100, 100);
  doc.text(`Cancellation Date: ${new Date().toLocaleString("en-IN")}`, 14, 40);
  doc.text(`Original Booking ID: BMT-${bookingData.id || "UNKNOWN"}`, 14, 46);

  // Divider
  doc.setDrawColor(200, 200, 200);
  doc.line(14, 50, 196, 50);

  const pricePerSeat = bookingData.price || 0;
  const seatsList = (bookingData.seats || "").split(",");
  const refundAmount = seatsList.length * pricePerSeat;

  // Details Table
  autoTable(doc, {
    startY: 56,
    theme: "grid",
    headStyles: { fillColor: [239, 68, 68] }, // Red header
    body: [
      ["Service", bookingData.name || "N/A"],
      ["Route", `${bookingData.source || ""} to ${bookingData.destination || ""}`],
      ["Travel Date", bookingData.travel_date || "N/A"],
      ["Cancelled Seats", bookingData.seats || ""],
      ["Refund Amount Initiated", `Rs. ${refundAmount.toLocaleString("en-IN")}`],
    ],
  });

  // Footer
  const finalY = doc.lastAutoTable.finalY || 150;
  doc.setFontSize(10);
  doc.setTextColor(150, 150, 150);
  doc.text("Refunds are processed within 3-5 business days.", 14, finalY + 15);

  // Save PDF
  doc.save(`Cancellation_Receipt_${bookingData.id}.pdf`);
};
