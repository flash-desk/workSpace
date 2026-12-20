# FlashDesk — Frontend

Web client for **FlashDesk**, a coworking-space booking platform for Alexandria, Egypt. Customers can search and filter workspaces (list or map), book a day pass or hourly slot, order café items to their desk, and follow notifications. Owners can sign up, go through onboarding and manage their own workspaces.

**Stack:** React 18 · Vite 5 · React Router 6 · Axios · Bootstrap 5 / React-Bootstrap · Bootstrap Icons · Leaflet (OpenStreetMap) · `qrcode-generator` · `@react-oauth/google`

---

## Table of contents

1. [Quick start](#quick-start)
2. [Environment variables](#environment-variables)
3. [How the app is wired](#how-the-app-is-wired)
4. [Routes (pages)](#routes-pages)
5. [API layer](#api-layer)
6. [State management](#state-management)
7. [Pages in detail](#pages-in-detail)
8. [Components](#components)
9. [lib/ helpers](#lib-helpers)
10. [Styles](#styles)
11. [Project structure](#project-structure)
12. [Known gaps](#known-gaps)

---

## Quick start

**Requirements:** Node.js 18+ and the **backend running** (see `backend/README.md`).

```bash
npm install
cp .env.example .env     # optional, see below
npm run dev              # http://localhost:5173
```

| Script | What it does |
|---|---|
| `npm run dev` | Vite dev server on port **5173** |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Serves the production build locally |

> The backend's `CLIENT_URL` must be `http://localhost:5173`, otherwise CORS and the links inside emails won't work.

---

## Environment variables

| Variable | Description |
|---|---|
| `VITE_API_TARGET` | Where the dev server proxies `/api` to. Default `http://127.0.0.1:4000` |
| `VITE_GOOGLE_CLIENT_ID` | Google OAuth client ID (same project as the backend's `GOOGLE_CLIENT_ID`). Without it the Google button won't work |

`VITE_API_TARGET` is only read by `vite.config.js` (dev proxy). In the browser all requests go to the relative path `/api/v1`, so for production you must serve the frontend and the API under the same origin (or add your own reverse-proxy rule for `/api`).

---

## How the app is wired

```
index.html
 └─ src/main.jsx
     ├─ GoogleOAuthProvider (VITE_GOOGLE_CLIENT_ID)
     ├─ BrowserRouter
     ├─ AuthProvider            ← current user + login/logout, restores the session on load
     └─ App.jsx                 ← all routes + <FloatingAssistant />
```

**Session handling**

- The **access token lives in memory only** (module variable in `api/client.js`). The **refresh token is an httpOnly cookie** set by the backend.
- On page load `AuthProvider` calls `POST /auth/refresh` then `GET /users/me`; if that works the user is signed in, otherwise they're a guest. `loading` is `true` until this finishes.
- An Axios **request interceptor** adds `Authorization: Bearer <token>`.
- An Axios **response interceptor** catches `401`, calls `/auth/refresh` once (concurrent calls share one refresh), then retries the original request. Auth endpoints themselves are excluded from this retry.
- `ProtectedRoute` redirects guests to `/login`, and users with a wrong role to `/`.

**After login** (`lib/ownerSetup.js → postLoginPath`):

| Role | Goes to |
|---|---|
| customer | `/` |
| owner, first time | `/owner/setup/profile` |
| owner, onboarding already seen | `/owner/hub` |

---

## Routes (pages)

Defined in `src/App.jsx`.

### Public

| Path | Page | Notes |
|---|---|---|
| `/` | `Home` | Hero search, categories, popular workspaces, why-FlashDesk, why-partner-with-us (owner CTA) |
| `/explore` | `Explore` | Search + filters, grid/map view, offers, top-rated, nearby. Query params: `q`, `category`, `type`, `view=map` |
| `/workspaces/:id` | `WorkspaceDetail` | `:id` = workspace slug. Gallery, space types, booking, café menu, message host, map |
| `/plans` | `Plans` | Member plans (pay-as-you-go / flex / nomad). Saving requires login |
| `/partners` | `PartnerNetwork` | Landing page for space owners |
| `/bookings` | `ComingSoon` | Placeholder (bookings list page not built yet) |
| `*` | — | Redirects to `/` |

### Auth

| Path | Page | Purpose |
|---|---|---|
| `/get-started` | `AccountType` | Choose Customer or Owner (`?type=owner` preselects) → `/register?type=...` |
| `/register` | `SignUp` | Create account (with optional Google button) |
| `/check-email` | `CheckEmail` | "Check your inbox" after sign-up |
| `/activate-account?token=` | `ActivateAccount` | Activates the account from the email link |
| `/login` | `SignIn` | Email + password, or Google |
| `/forgot-password` | `ForgotPassword` | Step 1: enter email |
| `/verify-otp` | `VerifyOtp` | Step 2: enter the 6-digit code (with resend) |
| `/reset-password` | `ResetPassword` | Step 3: new password. Token comes from the OTP step **or** from `?token=` (staff invite email) |
| `/reset-success` | `ResetSuccess` | Done screen |

### Logged-in

| Path | Page | Access |
|---|---|---|
| `/notifications` | `Notifications` | any logged-in user |
| `/dashboard` | `Dashboard` | any logged-in user (basic profile card + sign out) |

### Owner (role `owner` only)

| Path | Page | Purpose |
|---|---|---|
| `/owner/setup/profile` | `OwnerProfile` | Onboarding step 2: organisation, contact, payout and notification preferences |
| `/owner/setup/plan` | `OwnerPlan` | Onboarding step 3: choose a partner plan (monthly/annual billing) |
| `/owner/hub` | `OwnerHub` | Owner home: summary of profile + plan, link to workspaces |
| `/owner/workspaces` | `OwnerWorkspaces` | List of the owner's workspaces; toggle publish/draft, edit, delete |
| `/owner/workspaces/new` | `OwnerWorkspaceForm` | Create a workspace |
| `/owner/workspaces/:id/edit` | `OwnerWorkspaceForm` | Edit/delete a workspace (`:id` = slug) |

---

## API layer

All calls go through one Axios instance (`api/client.js`, `baseURL: "/api/v1"`, `withCredentials: true`). Errors are turned into readable text with `errorMessage(err)` (uses the backend's `message`, or "Cannot reach the server" when there's no response).

### `api/auth.js` → backend `/auth` and `/users/me`

| Function | Backend call |
|---|---|
| `registerUser(payload)` | `POST /auth/register` |
| `activateAccount(token)` | `GET /auth/activate-account?token=` |
| `loginUser({email,password})` | `POST /auth/login` |
| `googleLogin(idToken, accountType)` | `POST /auth/google` |
| `refreshSession()` | `POST /auth/refresh` |
| `logoutUser()` | `POST /auth/logout` |
| `forgotPassword(email)` | `POST /auth/forgot-password` |
| `verifyResetOtp(email, otp)` | `POST /auth/verify-reset-otp` |
| `resetPassword(resetToken, newPassword)` | `POST /auth/reset-password` |
| `getMe()` | `GET /users/me` |

### `api/site.js` → everything else (each function returns `response.data.data`)

| Function | Backend call |
|---|---|
| `fetchWorkspaces(params)` | `GET /workspaces` |
| `fetchWorkspace(slug)` | `GET /workspaces/:slug` |
| `fetchOffers()` | `GET /workspaces/offers` |
| `fetchMenu()` | `GET /workspaces/menu` |
| `sendHostMessage(slug, body)` | `POST /workspaces/:slug/messages` |
| `placeCafeOrder(slug, body)` | `POST /workspaces/:slug/orders` |
| `createBooking(body)` | `POST /bookings` |
| `fetchMyBookings()` | `GET /bookings/me` |
| `cancelBookingApi(id)` | `PATCH /bookings/:id/cancel` |
| `fetchNotifications()` | `GET /notifications` |
| `markNotificationRead(id)` | `PATCH /notifications/:id/read` |
| `markAllNotificationsRead()` | `PATCH /notifications/read-all` |
| `deleteNotification(id)` | `DELETE /notifications/:id` |
| `deleteAllNotifications()` | `DELETE /notifications` |
| `fetchMemberPlan()` | `GET /plans/me` |
| `saveMemberPlan(patch)` | `PUT /plans/me` |
| `fetchMyWorkspaces()` | `GET /workspaces/mine` |
| `fetchMyWorkspace(id)` | `GET /workspaces/mine/:id` |
| `createWorkspace(body)` | `POST /workspaces` |
| `updateWorkspace(id, body)` | `PUT /workspaces/mine/:id` |
| `deleteWorkspace(id)` | `DELETE /workspaces/mine/:id` |
| `uploadWorkspacePhotos(files)` | `POST /workspaces/mine/photos` (multipart, field `photos`) |

---

## State management

There is no Redux. Two mechanisms are used:

1. **`AuthContext`** (`context/AuthContext.jsx`) — `useAuth()` gives `{ user, loading, login, loginWithGoogle, logout }`.
2. **`lib/store.js`** — a tiny external store (`useSyncExternalStore`) for server data that many pages share. It loads data when the signed-in user changes and clears it on logout.

| Hook / action | What it does |
|---|---|
| `useNotifications()`, `unreadCount(list)` | Notification list (the navbar bell badge uses it) |
| `notifyActions.markRead / markAllRead / remove / deleteAll` | **Optimistic** updates: the UI changes first; if the API call fails the list is reloaded from the server |
| `loadNotifications()` | Force a reload (e.g. after a booking or café order, since the server created a notification) |
| `useBookings()`, `loadBookings()` | The user's bookings |
| `bookingActions.create(payload)` / `.cancel(id)` | Call the API, update the local list, reload notifications. They **throw** on validation/conflict errors so the page can show the server's message |
| `useMemberPlan()`, `setMemberPlan(patch)` | Selected member plan; rolled back if saving fails |
| `timeAgo(notification)` | "5 mins ago" style label |

---

## Pages in detail

### Browsing

- **Home** — Hero with search (sends to `/explore?q=`), category cards (→ `/explore?category=...`), popular workspaces, "Why choose us?" benefits, and a "Why partner with FlashDesk?" section with the owner call-to-action (via `listWorkspacePath`).
- **Explore** — Filters: search text, space type, neighborhood (`AREA_OPTIONS`), amenities, day-pass price range. **Filtering happens on the server** (`GET /workspaces` with the filters as query params, search typing debounced 250 ms). Switch between grid and map view (Leaflet). Also shows special offers (`/workspaces/offers`), "near you" and "top rated" blocks. The "near you" distances/opening text are placeholders from `lib/exploreData.js`.
- **WorkspaceDetail** (`/workspaces/:id`) — Loads the workspace by slug (loading / not found / error states). Features:
  - Gallery, amenities (`AMENITY_INFO`), reviews (sample content), map and transit info.
  - **Booking panel:** pick a space type, `Day Pass` or `Hours`, date, check-in / from–to hours (limited to the workspace's opening hours), units, and payment method (card / InstaPay / pay at desk). The total shown is an estimate — the server recomputes the price.
  - If the workspace has `autoApprove = true` the booking is **confirmed instantly** and a QR pass (`QrCode`) is shown; otherwise it's a **request** (`pending`) with a locked QR until the host approves.
  - Cancel an active or pending booking from the same panel.
  - **Café menu & order** to a desk (`fetchMenu`, `placeCafeOrder`) and **Message the host** (`sendHostMessage`).
  - Booking, ordering and messaging require login; guests are sent to `/login`.
- **Plans** — Three member plans (`payg`, `flex`, `nomad`) with a monthly/annual toggle; the choice is saved with `PUT /plans/me`. Logged-out visitors can preview annual pricing but are sent to `/login` when they pick a plan.
- **PartnerNetwork** — Marketing page for owners; CTAs depend on the user's role.
- **Notifications** — Tabs (All / Bookings / Feedback / Rewards), paging (10 at a time), mark-read, delete one/all. The server only stores the notification `type`; icon, colour and action buttons are chosen in the page (`STYLE` map).

### Auth

`SignUp` and `SignIn` share `AuthLayout`, `PasswordInput`, `GoogleButton`, `FormAlert`, `Spinner`. `SignUp` shows live password rules and a strength bar (`PasswordRules`) that mirror the backend rule (min 8 chars with a letter and a number). The backend only accepts **Gmail** addresses for email sign-up. Google sign-in uses the credential returned by Google as `idToken`.

### Owner area

- **Onboarding** (`OwnerProfile`, `OwnerPlan`) is stored in **`localStorage`** per user (`lib/ownerSetup.js`) because the backend has no endpoint for partner profiles/plans yet. Plans there (`Starter Host`, `Growth Studio`, `Enterprise`) are defined in `ownerSetup.js`.
- **OwnerWorkspaces** — table/cards from `GET /workspaces/mine` with the number of upcoming bookings; quick publish/draft switch (PUT), edit, delete (with `DeleteWorkspaceModal`, the server refuses if upcoming bookings exist).
- **OwnerWorkspaceForm** — Create/edit form: basic info, opening hours, neighborhood, address, **location picked on a map** (`LocationPicker`), amenities, **photo upload** (uploads first, then stores the returned URLs), `autoApprove` switch, and one or more **space types** (name, category, capacity, quantity, hourly price, day-pass price). Form rules live in `lib/workspaceForm.js` and mirror the backend validation (the backend validates again).

---

## Components

| Component | Purpose |
|---|---|
| `ProtectedRoute` | Auth/role guard for routes |
| `SiteNav`, `SiteFooter` | Main header (search/links, notification bell with unread count, user menu) and footer for the public/customer pages |
| `TopNav`, `HeroPanel`, `AuthLayout` | Layout for the auth pages (top bar + left marketing panel + card) |
| `OwnerSetupLayout` | Stepper layout for owner onboarding |
| `OwnerShell` | Owner area layout: top bar + sidebar (only *My Workspaces* and *Partner Plan* are real links; the rest are "coming soon") |
| `WorkspaceMap` | Leaflet map with pins; clicking a pin calls `onSelect(id)` |
| `LocationPicker` | Click or drag a pin to choose `{lat, lng}` |
| `Modal` | Accessible dialog (Esc/backdrop closes, focus handling, scroll lock) |
| `DeleteWorkspaceModal` | Confirm + call `deleteWorkspace` |
| `QrCode` | Local SVG QR code generator for the booking pass |
| `GoogleButton` | Styled "Continue with Google" over the real Google button |
| `PasswordInput`, `PasswordRules` | Password field with show/hide; strength bar and rules checklist |
| `FormAlert`, `Spinner`, `Divider`, `Logo` | Small UI pieces |
| `FloatingAssistant` | Floating assistant button — **visual only** for now |

---

## lib/ helpers

| File | Contents |
|---|---|
| `store.js` | Notifications / bookings / member-plan store (see above) |
| `ownerSetup.js` | `localStorage` onboarding state, `postLoginPath`, CTA paths, owner `PLANS`, price helpers |
| `exploreData.js` | Constants (space types, amenities, areas, price bounds, category→type map) and formatters (`fmtEGP`, `hourLabel`, `toISODate`, `arrivalText`, `mapsLink`, `shortName`). Also holds placeholder editorial content (`NEARBY`, `REVIEWS`, `TRANSIT`) |
| `workspaceForm.js` | Owner form state ↔ API body conversion and client-side validation |
| `tiles.js` | Adds the OpenStreetMap layer and automatically falls back to CARTO tiles if OSM can't be reached |

`TYPE_OPTIONS` must stay equal to `SPACE_TYPES` in the backend.

---

## Styles

| File | Used by |
|---|---|
| `styles.css` | Global + auth pages (imported in `main.jsx`) |
| `styles/site.css` | Public site: home, nav, footer, plans, partners, notifications |
| `styles/explore.css` | Explore and workspace detail (largest file) |
| `styles/owner.css` | Owner onboarding and owner area |

The three files in `styles/` are imported in `App.jsx`. Bootstrap CSS and Bootstrap Icons are imported in `main.jsx`.

---

## Project structure

```
frontend/
├── index.html                     Page shell + Google Fonts (Exo 2, Titillium Web)
├── vite.config.js                 Port 5173 + proxy /api → VITE_API_TARGET
├── package.json
├── .env.example
├── public/assets/                 logo.png, home/*, explore/* (demo images)
└── src/
    ├── main.jsx                   Providers + render
    ├── App.jsx                    Route table
    ├── styles.css · styles/       Stylesheets
    ├── api/                       client.js (Axios + token refresh) · auth.js · site.js
    ├── context/AuthContext.jsx    Auth state
    ├── lib/                       store · ownerSetup · exploreData · workspaceForm · tiles
    ├── components/                (see the Components table)
    └── pages/                     One file per route (see Routes)
```

---

## Known gaps

- `/bookings` is a "Coming soon" placeholder; the user's bookings are only visible inside each workspace page and as notifications.
- Owner profile and owner plan are saved in the browser (`localStorage`), not in the backend.
- The floating assistant, owner sidebar items other than *My Workspaces* / *Partner Plan*, and the Feedback / Rewards notification tabs are UI only.
- "Near you" distances, sample reviews and transit info are static placeholder content.
- Payment is not integrated: the chosen method is just recorded with the booking.
- The API base is the relative path `/api/v1`, so production needs the same origin or a reverse proxy.