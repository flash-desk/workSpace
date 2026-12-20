# FlashDesk

A coworking-space booking platform for **Alexandria, Egypt**. Customers discover workspaces on a list or map, book a day pass or an hourly slot, order café items to their desk and get notifications. Space owners register, go through onboarding and publish and manage their own workspaces.

| Part | Folder | Stack | Docs |
|---|---|---|---|
| REST API | [`backend/`](backend/) | Node.js · Express 5 · MongoDB (Mongoose) · JWT · Zod · Nodemailer | [backend/README.md](backend/README.md) |
| Web client | [`frontend/`](frontend/) | React 18 · Vite · React Router · Axios · Bootstrap · Leaflet | [frontend/README.md](frontend/README.md) |

---

## Features

**For customers**
- Sign up with email (activation link) or **Google**, password reset with a 6-digit OTP.
- Search workspaces and filter by space type, neighborhood, amenities and price; switch between **grid and map** (OpenStreetMap).
- Book a **day pass** or **hourly** slot with availability checks, server-calculated price, and a **QR pass**.
- Instant confirmation, or a **request** that the host must approve (per workspace setting).
- Order from the **café menu** to a desk, message the host, follow everything in the **notifications** page.
- Pick a **member plan** (pay-as-you-go / flex / nomad).

**For owners**
- Owner account and 3-step onboarding (account → profile → partner plan).
- Create / edit / publish / unpublish (draft) / delete workspaces with photos, location picked on a map, opening hours and several **space types** (desks, pods, meeting rooms, offices) each with quantity and prices.

**Security**
- Short-lived access token in memory + rotating **httpOnly refresh cookie** with reuse detection.
- Account lock after 5 failed logins, rate-limited reset flow, hashed tokens/OTPs, role-based access, validated input (Zod), image type checked by magic bytes.

---

## Architecture

```
┌────────────────────────┐   /api/v1/*   ┌──────────────────────────┐      ┌───────────┐
│ Frontend (React, Vite) │ ────────────► │ Backend (Express 5)      │ ───► │ MongoDB   │
│ http://localhost:5173  │  Vite proxy   │ http://localhost:4000    │      └───────────┘
│                        │ ◄──────────── │                          │ ───► Gmail (Nodemailer)
└────────────────────────┘  JSON+cookie  │  /uploads → image files  │ ───► Google (ID-token check)
                                          └──────────────────────────┘
```

- The browser only talks to the **frontend origin**; in development Vite proxies `/api` to the backend, so the refresh cookie stays same-site.
- The backend is a **modular monolith**: one folder per domain (`auth`, `users`, `workspaces`, `bookings`, `notifications`, `plans`), each with routes → controller → model → validation.
- Uploaded images are stored on the backend's disk (`uploads/`) and served from `/uploads`.

### Core concepts

- **Workspace** — a place (e.g. *The Desk Hub*), identified publicly by its **slug**.
- **Space type** — a kind of room inside a workspace (e.g. *Main Floor Flex Desk*, 14 units, 50 EGP/h, 300 EGP/day). Categories: `Shared workspace`, `Quiet pod`, `Meeting room`, `Private office`.
- **Booking** — a user's reservation of N units of a space type for a date and time range; code `FD-####-ALEX` (confirmed) or `REQ-####-ALEX` (waiting for approval).
- **Roles** — `customer`, `owner`, `staff`, `support`, `moderator`, `admin`, `super_admin`. Public sign-up creates only `customer` or `owner`.

### Typical flow

1. Customer registers → receives an activation email → activates → signs in.
2. Browses `/explore` (the server filters) → opens `/workspaces/:slug`.
3. Chooses a space type, date and time → `POST /bookings` → server checks hours, quantity and overlaps, computes the price, creates a notification.
4. Gets a QR pass (confirmed) or a pending request (if the host approves manually).
5. Optionally orders coffee to the desk (`POST /workspaces/:slug/orders`).

---

## Quick start

### Requirements

- **Node.js 18+** and npm
- **MongoDB** — local (`mongodb://127.0.0.1:27017`) or Atlas. With Docker: `docker run -d --name mongo -p 27017:27017 mongo:7`
- A **Gmail account with an App Password** (to send activation / reset emails)
- *(optional)* a **Google OAuth client ID** for "Continue with Google"

### Option A — one command (Linux / macOS / Git Bash)

```bash
./run.sh              # starts backend (4000) + frontend (5173)
./run.sh --install    # force `npm install` in both
./run.sh --seed       # load the demo workspaces again
```

`run.sh` creates the `.env` files from the `.env.example` files if they are missing, installs dependencies if needed, warns if MongoDB isn't reachable, seeds the demo workspaces on the first run, then starts both servers. **Ctrl+C stops both.**

### Option B — Windows

Double-click **`start.bat`**: it opens two terminals, one for the backend (`npm start`) and one for the frontend (`npm run dev`). Run `npm install` in both folders first, and `npm run seed` in `backend/` once.

### Option C — manually

```bash
# 1) backend
cd backend
npm install
cp .env.example .env      # fill in the values (see below)
npm run seed              # demo workspaces
npm start                 # http://localhost:4000

# 2) frontend (new terminal)
cd frontend
npm install
cp .env.example .env
npm run dev               # http://localhost:5173
```

Open **http://localhost:5173**. API health check: http://localhost:4000/health

### Configuration

**`backend/.env`**

```env
PORT_NUMBER=4000
MONGO_URI=mongodb://127.0.0.1:27017/coworking
JWT_ACCESS_SECRET=<long random string>
CLIENT_URL=http://localhost:5173
SERVER_URL=http://localhost:4000
EMAIL_USER=<your gmail>
EMAIL_APP_PASSWORD=<gmail app password>
GOOGLE_CLIENT_ID=<optional>
```

**`frontend/.env`**

```env
VITE_API_TARGET=http://localhost:4000
VITE_GOOGLE_CLIENT_ID=<same Google client id, optional>
```

All variables are explained in the two sub-READMEs.

> ⚠️ **Never commit or share real `.env` files** (they hold your database URI, JWT secret and email password). They are already in `.gitignore`; only the `.env.example` files are meant to be shared.

---

## Demo data

`npm run seed` (in `backend/`) loads 4 workspaces in Alexandria, each with space types and prices:

| Slug | Name | Neighborhood | Offer |
|---|---|---|---|
| `desk-hub` | The Desk Hub | Smouha | — |
| `flux` | Flux Co-working Space | Kafr Abdo | 2-for-1 Hour |
| `pivot` | Pivot Co-working Space | Smouha | 15% Off Week |
| `aura` | Aura Co-working Space | Stanley | 20% Off Pass |

It is safe to run again: it upserts, so existing ids and bookings are kept.

### Try it quickly

1. Go to `/get-started`, create a **customer** account with a `@gmail.com` address and activate it from the email.
2. Explore → open a workspace → book a slot → check **Notifications**.
3. Create a second account as an **owner** to go through onboarding and add your own workspace at `/owner/workspaces/new`.

---

## API overview

Base URL `/api/v1`. Full details and request/response shapes are in [backend/README.md](backend/README.md#api-reference).

| Area | Endpoints |
|---|---|
| **Auth** | `POST /auth/register` · `GET /auth/activate-account` · `POST /auth/login` · `POST /auth/google` · `POST /auth/refresh` · `POST /auth/logout` · `POST /auth/logout-all` · `POST /auth/forgot-password` · `POST /auth/verify-reset-otp` · `POST /auth/reset-password` |
| **Users** | `GET /users/me` · `GET /users` · `GET /users/:id` · `PATCH /users/:id` · `DELETE /users/:id` · `POST /users/staff` |
| **Workspaces (public)** | `GET /workspaces` · `GET /workspaces/offers` · `GET /workspaces/menu` · `GET /workspaces/:slug` |
| **Workspaces (user)** | `POST /workspaces/:slug/messages` · `POST /workspaces/:slug/orders` |
| **Workspaces (owner)** | `GET /workspaces/mine` · `GET /workspaces/mine/:id` · `POST /workspaces` · `PUT /workspaces/mine/:id` · `DELETE /workspaces/mine/:id` · `POST /workspaces/mine/photos` |
| **Bookings** | `POST /bookings` · `GET /bookings/me` · `PATCH /bookings/:id/cancel` |
| **Notifications** | `GET /notifications` · `PATCH /notifications/read-all` · `PATCH /notifications/:id/read` · `DELETE /notifications` · `DELETE /notifications/:id` |
| **Plans** | `GET /plans/me` · `PUT /plans/me` |

---

## Repository layout

```
.
├── run.sh                 Starts backend + frontend together (Linux/macOS)
├── start.bat              Same for Windows
├── .gitignore
├── backend/               Express API         → backend/README.md
│   ├── server.js
│   └── src/ (app.js, config, errors, integrations, middlewares, modules/*, seed, utils)
└── frontend/              React web client    → frontend/README.md
    └── src/ (api, context, lib, components, pages, styles)
```

---

## Troubleshooting

| Problem | Fix |
|---|---|
| `Database connection failed` on backend start | MongoDB isn't running or `MONGO_URI` is wrong |
| Explore page is empty | Run `npm run seed` in `backend/` |
| Browser shows CORS / cookie errors | `CLIENT_URL` in `backend/.env` must be exactly `http://localhost:5173`; use the frontend URL, not the backend one |
| Activation / reset email never arrives | Check `EMAIL_USER` / `EMAIL_APP_PASSWORD` (must be a Gmail **App Password**); errors are written to `backend/logs/` |
| "Please provide a valid Gmail address" | Email sign-up currently accepts only `@gmail.com` |
| Google button does nothing | Set `GOOGLE_CLIENT_ID` (backend) and `VITE_GOOGLE_CLIENT_ID` (frontend) and add `http://localhost:5173` as an authorized origin in Google Cloud |
| Images don't show after upload | `SERVER_URL` must be the URL the browser can reach the backend on |
| Port already in use | Change `PORT_NUMBER` (backend) and `VITE_API_TARGET` (frontend) together |

---

## Current limitations

- No payment provider: the chosen payment method is only recorded.
- Hosts can't yet accept/reject `pending` booking requests (no endpoint or UI).
- The "My bookings" page (`/bookings`) is a placeholder.
- Owner profile and partner plan are stored in the browser's `localStorage`, not the database.
- The floating assistant and part of the owner sidebar are UI placeholders.

See "Known gaps" in each sub-README for the technical details.
