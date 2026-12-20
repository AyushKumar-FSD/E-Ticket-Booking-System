// Sends email through Brevo's HTTPS API (works on Render free; SMTP ports are blocked there).
// Needs env vars: BREVO_API_KEY and MAIL_FROM (a sender you verified in Brevo).
async function sendMail(to, subject, text, attachments = []) {
  const key = process.env.BREVO_API_KEY;
  const from = process.env.MAIL_FROM;
  if (!key || !from) throw new Error("BREVO_API_KEY / MAIL_FROM not set");

  const res = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: { "api-key": key, "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({
      sender: { name: "BookMyTicket", email: from },
      to: [{ email: to }],
      subject,
      textContent: text,
      ...(attachments.length && { attachment: attachments }), // [{ name, content: base64 }]
    }),
  });
  if (!res.ok) throw new Error(`Brevo ${res.status}: ${await res.text()}`);
}

module.exports = { sendMail };
