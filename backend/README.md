# FlashDesk — Backend API

REST API for **FlashDesk**, a coworking-space booking platform for Alexandria, Egypt. It handles authentication (email + Google), user accounts, workspace listings, bookings, café orders, notifications and member plans.

**Stack:** Node.js (ES modules) · Express 5 · MongoDB + Mongoose 9 · JWT · Zod · Multer · Nodemailer · Winston

---

## Table of contents

1. [Quick start](#quick-start)
2. [Environment variables](#environment-variables)
3. [Conventions](#conventions)
4. [Authentication model](#authentication-model)
5. [Roles](#roles)
6. [API reference](#api-reference)
   - [System](#system)
   - [Auth `/auth`](#auth-apiv1auth)
   - [Users `/users`](#users-apiv1users)
   - [Workspaces `/workspaces`](#workspaces-apiv1workspaces)
   - [Bookings `/bookings`](#bookings-apiv1bookings)
   - [Notifications `/notifications`](#notifications-apiv1notifications)
   - [Plans `/plans`](#plans-apiv1plans)
7. [Data models](#data-models)
8. [Middlewares](#middlewares)
9. [Project structure](#project-structure)
10. [Seed data](#seed-data)
11. [Known gaps](#known-gaps)

---

## Quick start

**Requirements:** Node.js 18+, MongoDB (local or Atlas), a Gmail account with an [App Password](https://support.google.com/accounts/answer/185833) (for emails).

```bash
npm install
cp .env.example .env     # then fill in the values
npm run seed             # loads the demo workspaces (safe to re-run)
npm start                # nodemon server.js
```

You should see `MongoDB Connected` and `Server is running on port 4000`.
Health check: <http://localhost:4000/health> → `{"status":"OK"}`

| Script | What it does |
|---|---|
| `npm start` | Runs `nodemon server.js` (auto-restart on changes) |
| `npm run seed` | Upserts the demo workspaces + space types (`src/seed/seedWorkspaces.js`) |

---

## Environment variables

| Variable | Required | Description |
|---|---|---|
| `PORT_NUMBER` | yes | Port the server listens on (use `4000`, the frontend proxy expects it) |
| `MONGO_URI` | yes | MongoDB connection string, e.g. `mongodb://127.0.0.1:27017/coworking` |
| `JWT_ACCESS_SECRET` | yes | Secret used to sign the 15-minute access token |
| `JWT_REFRESH_SECRET` | no | Listed in `.env.example` but **not used** by the current code (refresh tokens are random opaque strings stored hashed in MongoDB) |
| `CLIENT_URL` | yes | Frontend origin, e.g. `http://localhost:5173`. Used for CORS and for the links inside emails |
| `SERVER_URL` | no | Public URL of this server, used to build uploaded-image URLs. Defaults to `http://localhost:<PORT_NUMBER>` |
| `EMAIL_USER` | yes* | Gmail address that sends activation / OTP / invite emails |
| `EMAIL_APP_PASSWORD` | yes* | Gmail App Password for `EMAIL_USER` |
| `GOOGLE_CLIENT_ID` | for Google sign-in | OAuth client ID used to verify Google ID tokens |
| `NODE_ENV` | no | `production` makes the refresh cookie `secure` and logging default to `info` |
| `UPLOADS_DIR` | no | Folder for uploaded images (default `uploads`, relative to where you start the server) |
| `LOG_LEVEL` | no | Winston level (default `debug`, or `info` in production) |

\* Registration still succeeds if sending the email fails (the error is only logged), but the user then can't activate the account.

---

## Conventions

- **Base URL:** `/api/v1` (except `/health` and `/uploads`).
- **Request body:** JSON, except where marked `multipart/form-data` (image uploads).
- **Auth header:** `Authorization: Bearer <accessToken>`.
- **Success envelope:**

  ```json
  { "status": "OK", "data": { ... } }
  ```
  `status` is the HTTP status text (`OK`, `Created`, ...). Some endpoints add `message` or `accessToken` next to `data`.

- **Error envelope:**

  ```json
  { "status": "Unprocessable Entity", "message": "date: date must be YYYY-MM-DD", "data": null }
  ```

- **Validation errors** (Zod) return **422** with `"<field path>: <message>"` for the first failing field.
- **Common status codes:** `400` bad input · `401` missing/invalid token · `403` forbidden · `404` not found · `409` conflict · `422` validation · `423` account locked · `429` rate-limited.
- **IDs:** workspaces are identified by their **slug** (e.g. `desk-hub`), bookings by their **code** (e.g. `FD-4821-ALEX`), everything else by Mongo `_id` (exposed as `id` where a DTO is used).
- **Images:** JPG / PNG / WEBP only; file type is checked by MIME type *and* by magic bytes. Files are saved to `UPLOADS_DIR` and served from `/uploads/<folder>/<uuid>.<ext>`.

---

## Authentication model

1. **Login** returns a short-lived **access token** (JWT, 15 min) in the JSON body, and sets a **refresh token** in an `httpOnly`, `sameSite=strict` cookie named `refreshToken` (`secure` in production).
2. When the access token expires the client calls `POST /auth/refresh`; the server **rotates** the refresh token (old one is revoked, a new one is set in the cookie).
3. **Reuse detection:** if a revoked refresh token is presented again, the whole token *family* is revoked and the user must log in again.
4. Refresh tokens are stored **hashed (SHA-256)**; DB lifetime is 30 days.
5. **Account lock:** 5 wrong passwords → locked for 15 minutes (`423`).
6. **Password change** (reset) sets `passwordChangedAt`: any access token issued before that moment is rejected, and all refresh tokens are revoked.
7. The `authenticate` middleware verifies the JWT, loads the user from MongoDB (so deleted users are rejected immediately) and sets `req.currentUser = { id, email, role, iat, exp }`.

---

## Roles

`customer` (default) · `owner` · `staff` · `support` · `moderator` · `admin` · `super_admin`

Public sign-up can only create **`customer`** or **`owner`** (`accountType`). Other roles are created by an admin through `POST /users/staff` (only `owner`, `support`, `moderator` are creatable there). `admin` / `super_admin` can't be created through the API.

---

## API reference

Legend for **Access**: 🌐 public · 🔐 any logged-in user · 🏠 owner/admin/super_admin · 🛡️ role-restricted (listed).

### System

| Method | Path | Access | Description |
|---|---|---|---|
| GET | `/health` | 🌐 | Returns `{ "status": "OK" }` |
| GET | `/uploads/*` | 🌐 | Static uploaded images (cached 7 days) |
| any | unknown path | 🌐 | `404` → `{ status: "Not Found", message: "Route not found" }` |

---

### Auth (`/api/v1/auth`)

#### `POST /auth/register` 🌐
Creates an account and emails an activation link (valid **24 h**).

- **Content-Type:** `multipart/form-data`
- **Fields**

  | Field | Type | Rules |
  |---|---|---|
  | `firstName` | string | min 2 chars |
  | `lastName` | string | min 2 chars |
  | `email` | string | valid email **and must end with `@gmail.com`** |
  | `password` | string | min 8 chars, at least one letter and one number |
  | `phone` | string | optional |
  | `accountType` | `customer` \| `owner` | optional, default `customer` |
  | `avatar` | file | optional, 1 image, max **2 MB** |

- **201:** `{ status: "Created", message: "Registration successful. Please check your email to activate your account." }`
- **Errors:** `400` email exists / not Gmail / weak password · `422` validation.
- The account starts with `isEmailVerified: false` and can't log in until activated.

#### `GET /auth/activate-account?token=<token>` 🌐
Activates the account from the email link.
- **200:** `{ message: "Account activated successfully" }`
- **Errors:** `400` missing, invalid or expired token · `404` user not found.

#### `POST /auth/login` 🌐
- **Body:** `{ "email": "...", "password": "..." }`
- **200:** `{ status, data: { user }, accessToken }` + `refreshToken` cookie. `user` has no `passwordHash`.
- **Errors (checked in this order):** `400` missing fields / user not found · `403` account deactivated · `423` account locked · `403` email not verified · `400` account is Google-only · `401` wrong password (increments the failed-attempts counter).
- On success the failed-attempts counter and lock are reset and `lastLoginAt` is updated.

#### `POST /auth/google` 🌐
Sign in / sign up with a Google **ID token** (`credential` from Google Identity Services).
- **Body:** `{ "idToken": "...", "accountType": "customer" | "owner" }` (`accountType` optional, only used when a new account is created)
- **Behavior:** verifies the token against `GOOGLE_CLIENT_ID`; if the email already exists the Google ID is linked to it, otherwise a new verified user is created (`authProvider: "google"`).
- **200:** same shape as `/auth/login`.
- **Errors:** `401` invalid/expired Google token · `400` Google email not verified · `403` account deactivated.

#### `POST /auth/refresh` 🌐 (needs the `refreshToken` cookie)
Issues a new access token and **rotates** the refresh cookie.
- **200:** `{ status, accessToken }`
- **Errors:** `401` no cookie · `403` invalid / expired token · `403` token reuse detected (all sessions of that family are revoked and the cookie is cleared) · `403` user inactive.

#### `POST /auth/logout` 🔐
Revokes the **current device's** refresh token and clears the cookie. **200:** `{ data: { message: "logged out" } }`

#### `POST /auth/logout-all` 🔐
Revokes **all** refresh tokens of the user (all devices). **200:** `{ data: { message: "logged out from all devices" } }`

#### Password reset (3 steps)

| Step | Endpoint | Rate limit |
|---|---|---|
| 1 | `POST /auth/forgot-password` | 3 requests / 15 min / IP |
| 2 | `POST /auth/verify-reset-otp` | 5 requests / 15 min / IP |
| 3 | `POST /auth/reset-password` | shares the same 5 / 15 min limiter as step 2 |

**1. `POST /auth/forgot-password`** — Body `{ "email" }`. Always answers `200` (`"If the email exists, a code will be sent"`) so it doesn't reveal which emails exist. If the user exists, a **6-digit OTP** valid **10 min** is emailed.

**2. `POST /auth/verify-reset-otp`** — Body `{ "email", "otp" }`. At most **5 wrong tries** per OTP (then `429`, request a new code). On success returns `{ data: { resetToken } }` valid **10 min**; the OTP is consumed.

**3. `POST /auth/reset-password`** — Body `{ "resetToken", "newPassword" }` (same password rules as register). Sets the new password, sets `passwordChangedAt`, **revokes every session**, clears the cookie. **200:** `"Password reset successfully"`.
Errors: `400` missing fields / weak password / invalid or expired reset session.

> The same `resetToken` mechanism is used by the **staff invite email**: the link `CLIENT_URL/reset-password?token=...` lets the invited person set their first password.

---

### Users (`/api/v1/users`)

All routes require login.

| Method | Path | Access | Description |
|---|---|---|---|
| GET | `/users/me` | 🔐 | Current user |
| GET | `/users` | 🛡️ admin, super_admin, support | Paginated user list |
| GET | `/users/:id` | 🛡️ admin, super_admin, support | One user |
| PATCH | `/users/:id` | 🔐 **self only** | Update own profile / avatar |
| DELETE | `/users/:id` | 🔐 **self only** | Soft-delete own account |
| POST | `/users/staff` | 🛡️ admin, super_admin | Create a staff account + invite email |

#### `GET /users/me`
**200:** `{ data: { user, role } }`. `404` if the user no longer exists.

#### `GET /users?page=1&limit=10`
Defaults: `page=1`, `limit=10`. **200:** `{ data: { users: [...] } }` (no total count is returned).

#### `GET /users/:id`
**200:** `{ data: <user> }` · `400` invalid Mongo id · `404` not found.

#### `PATCH /users/:id`
- **Content-Type:** `multipart/form-data`
- **Fields (all optional):** `firstName`, `lastName`, `phone`, `avatar` (image, max 2 MB — the old avatar file is deleted).
- Only the account owner can call it (`403 "You are not allowed to modify this user"` otherwise).
- **200:** `{ data: <user> }` · `400` invalid id · `404` not found.

#### `DELETE /users/:id`
Soft delete: sets `deletedAt` and `isActive = false`, revokes all refresh tokens, clears the cookie. Deleted users are hidden from every `find` query by a Mongoose pre-hook. **200:** `{ data: { message: "User deleted" } }`

#### `POST /users/staff`
- **Body:** `{ "firstName", "lastName", "email", "role" }` — `role` ∈ `owner | support | moderator`.
- Creates a user with a random throw-away password and `isEmailVerified: true`, then emails a **set-your-password link** (valid 10 min).
- **201:** `{ data: <user> }` · `409` email already used · `422` validation.

---

### Workspaces (`/api/v1/workspaces`)

A **workspace** is the whole place (e.g. "The Desk Hub"). Inside it there are **space types** (e.g. "Main Floor Flex Desk", "Boardroom") that carry the quantity and the prices. Allowed space-type categories: `Shared workspace`, `Quiet pod`, `Meeting room`, `Private office`.

Route order matters: fixed paths (`/offers`, `/menu`, `/mine...`) are declared **before** `/:slug`, so `mine`, `offers` and `menu` can't be used as a slug.

#### Public routes

##### `GET /workspaces` 🌐
Lists **published** workspaces that have at least one space type.

| Query | Type | Meaning |
|---|---|---|
| `q` | string (≤ 80) | Case-insensitive search in name, address, neighborhood, amenities |
| `type` | one of the 4 space types | Only workspaces that have a space type of this category |
| `neighborhood` | string | Exact neighborhood (`All Alexandria` = no filter) |
| `amenities` | comma-separated string | **All** listed amenities must be present, e.g. `Wi-Fi,Coffee` |
| `minPrice` / `maxPrice` | number | Day-pass price range; at least one space type must match (together with `type` when both are set) |

**200:** `{ data: { workspaces: [ { id, name, description, neighborhood, address, location, amenities, photos, host, rating, reviewCount, offerBadge, opensAt, closesAt, autoApprove, mapsLink, types: [...], startingPrice } ] } }`
`id` is the slug; `startingPrice` is the cheapest day pass.

##### `GET /workspaces/offers` 🌐
Published workspaces that have an `offerBadge` (e.g. `"20% Off Pass"`). Same item shape as the list above.

##### `GET /workspaces/menu` 🌐
The café menu (from `src/seed/menu.json`): `{ data: { menu: [ { cat, items: [ { id, name, price, desc } ] } ] } }`.

##### `GET /workspaces/:slug` 🌐
One published workspace with its `spaceTypes` (`id, name, type, capacity, quantity, hourlyPrice, dayPassPrice`). `404` if it doesn't exist or is a draft.

#### Logged-in user routes

##### `POST /workspaces/:slug/messages` 🔐
Sends a message to the host. **Body:** `{ "text": "1–1000 chars" }`. **201:** `{ data: null }`. `404` workspace not found.

##### `POST /workspaces/:slug/orders` 🔐
Places a café order to be delivered to the user's desk.
- **Body:**
  ```json
  {
    "items": [ { "itemId": "v60", "qty": 2, "note": "less sugar" } ],
    "deliverTo": "Desk 14"
  }
  ```
  `items`: 1–30 lines, `qty` 1–20, `note` ≤ 120 chars; `deliverTo` ≤ 80 chars.
- Names and prices are **taken from the server menu**, never from the client. Creates an `Order` and an `order_placed` notification.
- **201:** `{ data: { order: { id, total, count, deliverTo } } }` · `422` unknown `itemId` · `404` workspace not found.

#### Owner / admin routes (`/mine`) 🏠
Require login and role `owner`, `admin` or `super_admin`. An **owner** only sees and manages workspaces where `owner` is themself; **admin / super_admin** can manage all. For these routes `:id` is the workspace **slug**; a workspace the caller can't manage answers `404`.

##### `GET /workspaces/mine`
All managed workspaces (including drafts), newest first, each with `spaceTypes` and `upcomingBookings` (number of confirmed/pending bookings from today on, Cairo time).

##### `GET /workspaces/mine/:id`
One managed workspace with its `spaceTypes`.

##### `POST /workspaces/mine/photos`
- **Content-Type:** `multipart/form-data`, field name `photos`, up to **6** images, max **5 MB** each.
- **201:** `{ data: { urls: ["http://.../uploads/workspaces/<uuid>.jpg", ...] } }`
- Upload first, then put the URLs in the `photos` array when you create/update the workspace. If one file fails, files saved by that request are removed.

##### `POST /workspaces`
Creates a workspace (the caller becomes the `owner`; the slug is generated from the name and made unique: `my-space`, `my-space-2`, ...). If creating the space types fails, the workspace is deleted again (no half-created data).

**Body** (also used by `PUT`):

| Field | Rules |
|---|---|
| `name` | 2–80 chars |
| `description` | ≤ 1000 chars, default `""` |
| `status` | `published` (default) or `draft` |
| `opensAt`, `closesAt` | numbers 0–24 in steps of 0.5; `closesAt` must be after `opensAt` |
| `neighborhood` | 1–40 chars |
| `address` | 3–200 chars |
| `mapsLink` | optional URL or `""` (auto-built from `location` if empty) |
| `location` | `{ lat: -90..90, lng: -180..180 }` |
| `amenities` | array of ≤ 30 strings (deduplicated) |
| `photos` | array of ≤ 8 URLs (`http(s)://`, `/assets/...` or `/uploads/...`); **at least 1 is required to publish** |
| `autoApprove` | boolean, default `true` (`false` = bookings need host approval) |
| `spaceTypes` | 1–10 items (see below); names must be unique inside the workspace (case-insensitive) |

Space type item: `{ id?, name (2–60), type, capacity (1–500), quantity (1–500), hourlyPrice, dayPassPrice }`.

**201:** `{ data: { workspace } }`

##### `PUT /workspaces/mine/:id`
Full update with the same body as `POST /workspaces`.
- A space type **with `id`** is updated, **without `id`** is created, and one that is **missing** from the array is deleted.
- Deleting a space type that still has upcoming bookings → `409`.
- Uploaded photos that were removed from the array are deleted from disk.
- **200:** `{ data: { workspace } }`

##### `DELETE /workspaces/mine/:id`
Deletes the workspace together with its space types, bookings (history), messages, orders and uploaded photos.
`409` if it still has upcoming bookings (cancel them first, or set it to `draft` to hide it).

---

### Bookings (`/api/v1/bookings`)

All routes require login.

#### `POST /bookings` 🔐
- **Body:**

  | Field | Rules |
  |---|---|
  | `spaceTypeId` | 24-char hex id of the space type |
  | `date` | `YYYY-MM-DD`, today (Cairo time) or later |
  | `mode` | `day` (day pass) or `hours` |
  | `checkIn` | required when `mode = day`; 0.5-hour steps |
  | `from`, `to` | required when `mode = hours`; 0.5-hour steps, at least 1 hour |
  | `units` | integer 1–20, default 1 (how many desks / rooms) |
  | `paymentMethod` | `card`, `instapay` or `desk` (just a recorded choice — no payment provider yet) |

- **Server-side rules:**
  - Hours must be inside the workspace's opening hours; a day pass runs from `checkIn` until closing.
  - `units` can't exceed the space type's `quantity`.
  - The same user can't hold two overlapping bookings of the same space type (`409`).
  - Overlapping bookings of all users are summed; if `taken + units > quantity` → `409` ("Only N left…" / "fully booked").
  - **Price is always computed by the server:** `hourlyPrice × hours × units` or `dayPassPrice × units`.
  - `autoApprove = true` → status `confirmed`, code `FD-####-ALEX`. `autoApprove = false` → status `pending`, code `REQ-####-ALEX`.
  - A `booking_confirmed` or `booking_requested` notification is created.
- **201:** `{ data: { booking } }` where

  ```json
  {
    "id": "FD-4821-ALEX", "status": "confirmed", "date": "2026-12-25", "mode": "hours",
    "startHour": 10, "endHour": 13, "units": 1, "total": 240, "paymentMethod": "card",
    "createdAt": "...",
    "spaceType": { "id": "...", "name": "...", "type": "Meeting room" },
    "workspace": { "id": "desk-hub", "name": "The Desk Hub", "neighborhood": "Smouha" }
  }
  ```
- **Errors:** `404` space not found / workspace not published · `409` conflict or sold out · `422` invalid date/time/units.

#### `GET /bookings/me` 🔐
The user's latest 100 bookings, newest first. **200:** `{ data: { bookings: [...] } }`

#### `PATCH /bookings/:id/cancel` 🔐
`:id` is the booking **code** (`FD-1234-ALEX` or `REQ-1234-ALEX`). Only the booking's owner can cancel it, and only if its status is `confirmed` or `pending` (`409` otherwise). Sets status `canceled` and creates a `booking_canceled` notification.
**200:** `{ data: { booking } }` · `404` not found.

---

### Notifications (`/api/v1/notifications`)

All routes require login and only touch the caller's own notifications. Types: `booking_confirmed`, `booking_requested`, `booking_canceled`, `order_placed`. Notifications are created by the server (bookings and orders); there is no "create" endpoint. A failure to create one never breaks the action that triggered it.

| Method | Path | Description |
|---|---|---|
| GET | `/notifications` | Latest 200, newest first → `{ data: { notifications: [ { id, type, title, body, isRead, createdAt } ] } }` |
| PATCH | `/notifications/read-all` | Mark all as read → `{ data: null }` |
| DELETE | `/notifications` | Delete all → `{ data: null }` |
| PATCH | `/notifications/:id/read` | Mark one as read → `{ data: { notification } }` · `404` |
| DELETE | `/notifications/:id` | Delete one → `{ data: null }` · `404` |

---

### Plans (`/api/v1/plans`)

The **member plan** a customer selected. It only records intent — there is no billing yet.

| Method | Path | Description |
|---|---|---|
| GET | `/plans/me` | → `{ data: { memberPlan: { plan, billing } } }`. Defaults to `flex` / `monthly` if the user never chose |
| PUT | `/plans/me` | Body: `plan` (`payg` \| `flex` \| `nomad`) and/or `billing` (`monthly` \| `annual`) — at least one. Upserts and returns the new `memberPlan` |

---

## Data models

| Model | Collection purpose | Key fields |
|---|---|---|
| `User` | Accounts | `firstName`, `lastName`, `email` (unique), `passwordHash` (`select: false`), `googleId`, `authProvider` (`local`/`google`), `phone`, `avatarUrl`, `role`, `isEmailVerified`, `isActive`, `failedLoginAttempts`, `lockedUntil`, `passwordChangedAt`, `deletedAt` |
| `RefreshToken` | Sessions | `user`, `tokenHash`, `family`, `revokedAt`, `replacedByTokenHash`, `userAgent`, `ip`, `expiresAt` (auto-expires) |
| `EmailVerificationToken` | Account activation | `user`, `tokenHash`, `expiresAt` (auto-expires) |
| `PasswordResetToken` | OTP + reset session | `user`, `otpHash`, `resetTokenHash`, `attempts`, `expiresAt` (auto-expires) |
| `Workspace` | A place | `slug` (unique), `owner`, `name`, `status`, `opensAt`, `closesAt`, `neighborhood`, `address`, `location`, `amenities`, `photos`, `autoApprove`, `host`, `rating`, `reviewCount`, `offerBadge` |
| `SpaceType` | Rooms inside a workspace | `workspace`, `name` (unique per workspace), `type`, `capacity`, `quantity`, `hourlyPrice`, `dayPassPrice` |
| `Booking` | Reservations | `code` (unique), `user`, `spaceType`, `date`, `mode`, `startHour`, `endHour`, `units`, `total`, `paymentMethod`, `status` (`confirmed`/`pending`/`canceled`) |
| `Message` | User → host messages | `user`, `workspace`, `text` |
| `Order` | Café orders | `user`, `workspace`, `items[]`, `total`, `deliverTo` |
| `Notification` | In-app notifications | `user`, `type`, `title`, `body`, `isRead` |
| `MemberPlan` | Selected member plan | `user` (unique), `plan`, `billing` |

Relations: `Workspace 1—N SpaceType`, `SpaceType 1—N Booking`, `User 1—N Booking / Notification / Order / Message`, `User 1—N Workspace` (as owner).

---

## Middlewares

| File | Purpose |
|---|---|
| `authenticate.js` | Verifies the Bearer JWT, loads the user, rejects tokens issued before the last password change |
| `optionalAuthenticate.js` | Same, but a missing/invalid token just means "guest" (currently not attached to any route) |
| `authorize.js` | `authorize(...roles)` — allows only the listed roles (`403` otherwise) |
| `requirePermission.js` | `requirePermission(...keys)` — checks `req.currentUser.permissions` (currently unused) |
| `checkUserOwnership.js` | `req.currentUser.id` must equal `req.params.id` |
| `validate.js` | Runs Zod schemas on `params` / `query` / `body`; replaces them with the parsed (typed, trimmed, defaulted) values; `422` on failure |
| `uploadMemory.js` | `uploadMemory(maxMB, maxFiles)` — Multer in-memory upload, only JPG/PNG/WEBP |
| `rateLimit.js` | `forgotPasswordLimiter` (3 / 15 min) and `otpAttemptLimiter` (5 / 15 min) |
| `catchAsync.js` | Forwards async errors to the error handler |
| `notFound.js` | 404 for unknown routes |
| `globalErrorHandler.js` | Converts any error to the JSON error envelope (Multer errors → `400`) |

---

## Project structure

```
backend/
├── server.js                      Entry: loads .env, connects to MongoDB, starts Express
├── package.json
├── .env.example
├── logs/                          Winston log files (combined, error, exceptions, rejections)
└── src/
    ├── app.js                     Express app: CORS, JSON, cookies, /uploads, routes, error handlers
    ├── config/cookieOptions.js    httpOnly refresh-token cookie settings
    ├── errors/AppError.js         Error class (message + status code + status text)
    ├── integrations/
    │   ├── email.service.js       Gmail via Nodemailer: activation, reset OTP, staff invite
    │   └── fileStorage.service.js Save/delete images on disk (+ magic-byte type check)
    ├── middlewares/               See the table above
    ├── modules/
    │   ├── auth/                  routes · controller · service (token issue/rotate/revoke, Google verify) · validation · models/
    │   ├── users/                 routes · controller · model · validation
    │   ├── workspaces/            routes · controller (public) · manage.controller (owner) · model · validation
    │   ├── bookings/              routes · controller · model · validation
    │   ├── notifications/         routes · controller · model · service (createNotification)
    │   └── plans/                 routes (inline handlers) · model
    ├── seed/
    │   ├── seedWorkspaces.js      `npm run seed`
    │   ├── workspaces.seed.json   4 demo workspaces with their space types
    │   └── menu.json              Café menu
    └── utils/                     generateJWT · hash (sha256, tokens, OTP) · roles · sanitizeUser · toClient · validations · httpStateText · logger
```

---

## Seed data

`npm run seed` upserts (by slug / name, so re-running keeps existing ids and bookings):

| Slug | Name | Neighborhood | Offer badge |
|---|---|---|---|
| `desk-hub` | The Desk Hub | Smouha | — |
| `flux` | Flux Co-working Space | Kafr Abdo | 2-for-1 Hour |
| `pivot` | Pivot Co-working Space | Smouha | 15% Off Week |
| `aura` | Aura Co-working Space | Stanley | 20% Off Pass |

It also removes data left over from older schema versions (old `venues` / `spaces` / `units` collections and old-format bookings, notifications, messages and orders).

---

## Known gaps

Things a reader of the code should know (not bugs that break the app, but worth fixing before production):

- **No host-side booking approval endpoint.** Workspaces with `autoApprove: false` create `pending` bookings, but nothing yet lets the owner accept/reject them.
- **No payment provider.** `paymentMethod` is only stored; the UI text about authorization/capture is presentational.
- `POST /auth/login` has no rate limiter (only the per-account lock); a comment in `auth.routes.js` already flags it.
- `POST /auth/login` distinguishes "user not found" from "wrong password" (account enumeration).
- Refresh cookie `maxAge` is 7 days but the token lives 30 days in MongoDB.
- `app.js` CORS options contain a typo key `seurity` (ignored by `cors`).
- Unused code: `requirePermission`, `optionalAuthenticate`, `JWT_REFRESH_SECRET`, and an unused `import { id } from "zod/locales"` in `users.controller.js`.
- `GET /users` returns no total count for pagination.
- Registration only accepts `@gmail.com` addresses.