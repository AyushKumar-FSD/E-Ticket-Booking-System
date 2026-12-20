# BookMyTicket — E-Ticket Booking System

A full-stack web app for searching and booking train and flight tickets. Users sign up
with an email OTP, search a route, pick seats for a travel date, book, and get the PDF
ticket by email. They can also download it again, cancel with a PDF receipt, and reset a
forgotten password with an OTP.

> **Educational project.** It is a demo, not a real booking service. Read the
> [Cautions](#cautions) before using it for anything else, and read the
> [License](#license): **you must ask permission before using or changing this code.**

---

## Features

- Sign up with email + OTP verification, and log in (passwords are hashed with bcrypt)
- **Forgot password:** reset it with an emailed OTP (and get a "password changed" notice)
- **Search box** with city suggestions, a swap button, a date field with Today / Tomorrow /
  Next week shortcuts, and a train / flight / all filter
- Seat map per transport and per travel date (booked seats shown for that date)
- Book seats and download a PDF ticket; the **booking email has `ticket.pdf` attached**
- Cancel a booking and download a cancellation receipt (a cancellation email is sent too)
- "My Bookings" dashboard for each user
- **Back navigation everywhere:** Back buttons on every page, and the browser/phone Back
  button moves between the app's pages instead of leaving the site

## Tech stack

| Part | Tools |
|---|---|
| Frontend | React 19, Vite, axios, jsPDF (+ autotable) |
| Backend | Node.js, Express 5, SQLite (`sqlite3` 5.1.7), bcrypt, cors |
| Email | [Brevo](https://www.brevo.com) transactional email **HTTP API** |
| Hosting | GitHub (code), Render (backend Web Service + frontend Static Site) |

## Project structure

```
E-Ticket-Booking-System/
├── backend/
│   ├── server.js        # API routes (OTP, signup, login, forgot/reset password, cities, search, seats, book, cancel)
│   ├── db.js            # SQLite tables + sample train/flight data (seeded on first start)
│   ├── mailer.js        # Sends email (with optional attachments) through Brevo's API
│   ├── ticketPdf.js     # Builds the ticket PDF that is attached to the booking email
│   └── package.json
├── frontend/
│   ├── src/pages/       # Landing, Login, Signup, ForgotPassword, Results, Seats, Summary, Dashboard
│   ├── src/services/    # api.js (backend calls), pdf.js (ticket/receipt PDFs)
│   └── package.json
├── LICENSE
└── README.md
```

## How it works

1. The browser (React) calls the backend over HTTPS using the address in `VITE_API_URL`.
2. On signup, `POST /send-otp` makes the **server** create a 6-digit OTP, keep it in memory
   for 5 minutes, and email it through Brevo. `POST /signup` checks the OTP, then saves the
   user.
3. Search, seats, booking and cancel are plain REST calls; data lives in a SQLite file
   (`backend/database.db`, created automatically).
4. After a booking the server builds the ticket PDF (`ticketPdf.js`) and emails it as an
   attachment. After a cancellation it emails a notice.
5. Forgot password works like signup: `POST /forgot-password` emails an OTP,
   `POST /reset-password` checks it and saves the new password. The reply is the same
   whether or not the email is registered, so the endpoint doesn't reveal who has an account.
6. `GET /cities` feeds the suggestions in the search box.
7. The frontend keeps its own page history (`App.jsx`), so the browser Back button works.

## Environment variables

| Where | Name | Required | What it is |
|---|---|---|---|
| Backend | `BREVO_API_KEY` | Yes | Brevo API key (starts with `xkeysib-`). Secret. |
| Backend | `MAIL_FROM` | Yes | A sender email you verified in Brevo. |
| Backend | `PORT` | No | Render sets it for you. Defaults to `5000` locally. |
| Frontend | `VITE_API_URL` | Yes in production | Your backend's URL, **no trailing slash**. Defaults to `http://localhost:5000`. |

Never put these values in the code or commit them to GitHub.

---

## Run locally

You need Node.js 22 (the project was built and tested with Node 22; Vite 8 needs at least 20.19).

**Backend**

```bash
cd backend
npm install
# set the email variables for this terminal session, then start:
#   macOS/Linux:   export BREVO_API_KEY=xkeysib-...  MAIL_FROM=you@example.com
#   PowerShell:    $env:BREVO_API_KEY="xkeysib-..."; $env:MAIL_FROM="you@example.com"
npm start
```

It runs on `http://localhost:5000`. Without the two email variables the app still runs,
but sending an OTP will fail ("Could not send OTP email").

**Frontend** (in a second terminal)

```bash
cd frontend
npm install
npm run dev
```

Open the address Vite prints (usually `http://localhost:5173`).

---

## Deploy: GitHub + Brevo + Render

Do the steps in this order. The frontend needs the backend's URL, and the backend needs
the Brevo key.

### 1. Put the code on GitHub (drag and drop)

1. Unzip the project on your computer.
2. On github.com click **+ → New repository**. Name it, choose Public or Private, and do
   **not** tick "Add a README" (this project has one).
3. On the empty repo page click **uploading an existing file**.
4. Open the unzipped folder and drag in its **contents**: the `backend` folder, the
   `frontend` folder, `README.md`, `LICENSE` and `.gitignore`. Drag the folders
   themselves, not the files inside them, so the repo's top level shows `backend` and
   `frontend`.
5. Click **Commit changes**.

**Check:** the top level must show `backend` and `frontend`. If you see `src`, `server.js`
or `package.json` there, the folders got merged. Delete the repo and upload again.

Do **not** upload `node_modules`, `*.db` files or any file holding keys. GitHub's web
uploader ignores `.gitignore`, so check what you drag.

### 2. Set up Brevo (email)

1. Create a free account at brevo.com.
2. Open **Settings → Senders, Domains & Dedicated IPs → Senders**. Your sign-up email is
   already a sender. Make sure it shows **Verified**. Use that email as `MAIL_FROM`.
   (To use another address, click **Add sender** and verify it by email.)
3. Open **Settings → SMTP & API → API Keys** and click **Generate a new API key**.
   - Access: **Restricted**
   - Permissions: **Transactional email → All**, everything else **None**
   - Copy the key immediately. Brevo shows it only once.

### 3. Deploy the backend on Render (Web Service)

1. In Render click **New → Web Service** and pick your repo.
2. Settings:
   - **Root Directory:** `backend`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Instance type:** Free
3. Under **Environment** add `BREVO_API_KEY` and `MAIL_FROM`.
4. Deploy. When it says **Live**, open the service URL. `Cannot GET /` means the server
   is running.
5. Test the data route in a browser (replace the address with yours):
   `https://YOUR-BACKEND.onrender.com/search?source=Delhi&destination=Mumbai`
   You should see JSON with a train and a flight.

### 4. Deploy the frontend on Render (Static Site)

1. Click **New → Static Site** and pick the same repo.
2. Settings:
   - **Root Directory:** `frontend`
   - **Build Command:** `npm install && npm run build`
   - **Publish Directory:** `dist`
3. Under **Environment** add `VITE_API_URL` = your backend URL from step 3
   (for example `https://YOUR-BACKEND.onrender.com`, **no slash at the end**).
4. Deploy. The Static Site's URL is your live app.

### 5. Test the live site

Sign up (the OTP should arrive by email), log in, search Delhi → Mumbai, pick seats,
book, download the PDF ticket, then cancel the booking.

### Updating later

Edit a file on GitHub (pencil icon) or upload the changed files again. Render redeploys
automatically on each commit. If you change `VITE_API_URL`, use **Manual Deploy → Clear
build cache & deploy** on the Static Site, because the value is baked into the build.

---

## Cautions

**Hosting limits (Render free tier)**
- **The database resets.** SQLite is a file on the server's disk, and the free tier wipes
  it on every redeploy or restart. Accounts and bookings disappear. Create a fresh test
  account right before a demo. Keeping data needs a paid persistent disk or a hosted
  database.
- **The backend sleeps** when idle. The first request after a while can take about 50
  seconds.
- **SMTP is blocked.** Free Render services cannot use SMTP ports (25, 465, 587), so
  Gmail SMTP will not work there. That is why the app uses Brevo's HTTPS API. Do not
  switch back to SMTP on the free tier.

**Email**
- **The Brevo key expires after 90 days without use.** Normal use of the site (OTPs,
  bookings) keeps it active. If OTP emails stop after a long break, look in the Render
  logs for `Brevo 401`, create a new key, and update `BREVO_API_KEY` on Render.
- **Emails may land in spam.** The sender is a Gmail address and the domain is not
  authenticated. Check the spam folder when testing.
- OTPs (signup and password reset) are kept in the server's memory, so a restart or
  redeploy clears pending OTPs. Just request a new one.
- The PDF is attached to the booking email. If building it ever fails, the email is still
  sent without the attachment (see the Render logs for `ticket pdf failed`).
- Brevo's free plan has a daily sending limit. Check their pricing page for the current
  number.

**Keep these exactly as they are**
- Keep `"sqlite3": "5.1.7"` in `backend/package.json`. Version 6 crashes on Render with a
  `GLIBC_2.38 not found` error.
- `VITE_API_URL` is read when the frontend is **built**. Changing it needs a rebuild.
- The ticket PDF layout exists twice: `frontend/src/services/pdf.js` (download button) and
  `backend/ticketPdf.js` (email attachment). If you change one, change the other.

**Security (known limits of this demo)**
- The admin login (`admin@gmail.com` / `admin123`) is written in `frontend/src/pages/Login.jsx`
  and the admin role is only a browser value, so anyone can fake it. Do not rely on it.
- The API has no login tokens: anyone can request `/bookings/:user_id` or call `/cancel`
  for another user's booking.
- `/book` does not check on the server whether a seat is already taken, so two users could
  book the same seat.
- Never commit API keys, `.env` files or `*.db` files. If a key leaks, delete it in Brevo
  and create a new one.
- Do not use real personal or payment data. There is no payment system.

---

## Troubleshooting

| Problem | What to check |
|---|---|
| Render deploy fails with `GLIBC_2.38 not found` | `sqlite3` must be `5.1.7` in `backend/package.json`, with no old `package-lock.json` pinning version 6. |
| Site loads but search or login fails | Browser DevTools → Network tab. If requests go to `localhost`, `VITE_API_URL` was missing at build time: set it and redeploy with a cleared build cache. |
| "Could not send OTP email" | Check the Render logs for `send-otp failed: Brevo ...`. Common causes: wrong or missing `BREVO_API_KEY`, `MAIL_FROM` not a verified sender, or the key expired. Also check **Transactional → Email logs** in Brevo. |
| OTP email not arriving | Look in spam. Check Brevo's Email logs for blocked or delayed mail. |
| Booking email has no `ticket.pdf` | Check Render logs for `ticket pdf failed`. Brevo's limit for attachments is a few MB, and our PDF is about 10 KB, so this should not be size. |
| Password reset says OTP sent but nothing arrives | The email may not be registered (the app says "sent" either way). Check the spelling and the spam folder. |
| First request is very slow | The free backend was asleep. Wait up to a minute. |
| Accounts or bookings vanished | The free tier reset the database. See Cautions. |
| Repo top level shows `src` or `server.js` | The `frontend` and `backend` folders were merged during upload. Re-upload the folders themselves. |

---

## License

Copyright (c) 2026 Ayush Kumar. **All rights reserved.**

You may view the code on GitHub, but you may **not use, copy, modify, deploy, distribute or
submit it as your own work without the owner's written permission.** To ask for
permission, contact the owner through the GitHub profile
[AyushKumar-FSD](https://github.com/AyushKumar-FSD) and explain what you want to do.

The full terms are in the [LICENSE](LICENSE) file.

## Author

Ayush Kumar — [github.com/AyushKumar-FSD](https://github.com/AyushKumar-FSD)
