# HomeServe — Home Services Platform

A full-stack MERN (MongoDB, Express, React, Node.js) web application for booking and managing on-demand home services with real-time worker dispatch and status tracking over Socket.io.

## Features

### Customer
- **Authentication & Profile:** Register, sign in (including demo quick-login), persist JWT sessions, and update profile details (`/profile`).
- **Service Discovery:** Browse categories and top services on the home page (`/`), and search or filter active services by category (`/services`).
- **Booking Creation & Redirect:** Schedule a service with a required address, preferred date, and optional notes (`POST /api/bookings`), redirecting directly to `/bookings/:id`.
- **Bookings & Live Tracking:** View booking history, cancel active bookings, or click `Track Status →` on active bookings (`/bookings`), and watch live worker assignment and job progress (`SEARCHING` → `ASSIGNED` → `ON_THE_WAY` → `ARRIVED` → `IN_PROGRESS` → `COMPLETED`) on `/bookings/:id`.

### Worker
- **Dashboard & Availability:** View rating, completed job count, connection state, active job, and recent job history (`/worker/dashboard`), and toggle online/offline availability.
- **Real-Time Job Lifecycle:** Receive incoming `receive_request` popups (30-second countdown via `BookingManager`), accept or reject requests, advance job status step-by-step, or cancel jobs via Socket.io.
- **Worker Profile:** Edit service category, hourly rate, experience, phone, and bio (`/worker/profile`).

## Technologies

- **Frontend:** React 18, Vite 4, React Router v6, Axios, Socket.io Client, `react-hot-toast`
- **Backend:** Node.js, Express 4, Socket.io 4, Mongoose 7, `bcryptjs`, `jsonwebtoken`, `cors`, `dotenv`
- **Database:** MongoDB

## Architecture

```text
home-services/
├── client/                  # React + Vite SPA (proxies /api -> localhost:5000)
│   └── src/
│       ├── api/             # Axios instance, JWT interceptor, REST helpers
│       ├── components/      # Header, ProtectedRoute, LoadingSpinner, BookingRequestCard, etc.
│       ├── context/         # AuthContext (JWT + user state) & SocketContext (Socket.io)
│       └── pages/           # Auth, Customer, and Worker pages
├── server/                  # Express + Socket.io API server
│   ├── config/              # MongoDB connection (db.js)
│   ├── controllers/         # Auth, Services, Bookings, Workers business logic
│   ├── middleware/          # JWT auth guards (protect, userOnly, workerOnly) & errorHandler
│   ├── models/              # Mongoose schemas: User, Service, Booking, Review
│   ├── routes/              # /api/auth, /api/services, /api/bookings, /api/workers
│   ├── socket/              # Socket.io JWT auth & real-time event handlers
│   ├── utils/               # BookingManager (batched worker dispatch + 30s retry timers)
│   ├── seed.js              # Database seeder (16 services, 8 workers, 1 test user)
│   └── server.js            # Express & HTTP/Socket.io entry point
└── screenshots/             # UI screenshots captured during browser testing
```

- **REST + WebSocket Flow:** `POST /api/bookings` persists a `SEARCHING` booking and invokes `global.bookingManager.startSearch(bookingId)` to emit `receive_request` in batches of up to 5 available category-matched workers (falling back to any online worker) with a 30-second timeout and up to 2 retries. When a worker emits `accept_request`, `BookingManager` atomically assigns the booking and emits `booking_confirmed` to the customer room (`user_<id>`) and `job_assigned` to the worker. `SocketContext.jsx` keys its connection effect on `token` and `user._id || user.id` so local `user` updates (such as toggling availability) do not disconnect the socket.

## Setup

### Prerequisites
- Node.js (`v16+`; verified locally on `v22.21.0`)
- MongoDB running locally (default `mongodb://localhost:27017/home-services`) or a MongoDB Atlas URI

### Installation

1. **Clone the repository:**
   ```bash
   git clone https://github.com/MGanesh07/Home-Service.git
   cd Home-Service
   ```

2. **Install dependencies and configure environment variables (Server):**
   ```bash
   cd server
   npm install
   cp .env.example .env
   ```
   Update `server/.env` with your values (`PORT`, `MONGO_URI`, `JWT_SECRET`, `CLIENT_URL`).

3. **Seed the database:**
   ```bash
   npm run seed
   ```
   This clears existing `Service` and `User` collections and seeds 16 services, 8 workers, and demo accounts:
   - **Demo Customer:** `user@test.com` / `user123`
   - **Demo Worker:** `rajesh@worker.com` / `worker123`

4. **Install dependencies (Client):**
   ```bash
   cd ../client
   npm install
   ```

## How to Run

1. **Start the backend server** (from `server/`):
   ```bash
   npm start        # or npm run dev for nodemon auto-reload
   ```
   Runs on `http://localhost:5000` (health check: `GET /api/health`).

2. **Start the frontend dev server** (from `client/`):
   ```bash
   npm run dev
   ```
   Runs on `http://localhost:5173`.

## Screenshots

### Login Page (`/login`)
![Login Page](screenshots/login-page.png)

### Customer Home (`/`)
![Customer Home](screenshots/customer-home.png)

### Services Booking Form (`/services`)
![Services Booking Form](screenshots/services-booking-form.png)

### My Bookings (`/bookings`)
![My Bookings](screenshots/my-bookings.png)

### Worker Dashboard — New Request (`/worker/dashboard`)
![Worker Dashboard New Request](screenshots/worker-dashboard-new-request.png)

### Customer Live View — Assigned Worker (`/bookings/:id`)
![Customer Assigned Worker](screenshots/customer-assigned-worker.png)

## Known Limitations

- **Unused UI Components & Review System:** `SearchingScreen.jsx`, `WorkerAssignedCard.jsx`, and `ServiceCard.jsx` are not wired into pages, and the `Review` model (`server/models/Review.js`) has no routes, controller logic, or rating UI.
- **Security & Authorization Gaps:**
  - `POST /api/auth/register` (`server/controllers/authController.js`) accepts `req.body.role` directly from clients, allowing self-registration as a `worker`.
  - Socket.io handlers (`accept_request`, `update_status`, `toggle_availability`, `cancel_booking` in `server/socket/socketHandler.js`) do not verify worker role or booking participant ownership.
  - `update_status` does not enforce sequential state transitions and increments `totalJobs` before verifying the booking update succeeded.
  - `PUT /api/workers/availability` (`server/controllers/workerController.js`) does not validate that `isAvailable` is a boolean.
- **Volatile Dispatch & Hardcoded Socket URL:** `BookingManager` stores `pendingRequests` in an in-memory `Map` (lost on server restart), `disconnect` marks workers offline immediately on socket disconnect, and `SocketContext.jsx` hardcodes `http://localhost:5000`.
- **Category Mismatch:** `HomePage.jsx` includes `AC Repair` and `Renovation` quick-links, while `seed.js` defines `AC Service` and `Pest Control` (no `Renovation` services exist).
- **No Automated Tests:** Neither `server/package.json` nor `client/package.json` includes an automated test suite.

## AI Development Experience

This project was built using **Antigravity**. **Code0** was used for the following three tasks, and live browser testing afterward uncovered booking navigation and worker-disconnect bugs that were fixed using **Antigravity** (not Code0):

1. **Tracing the Booking Flow (`startSearch` Never Called)**
   - **How Code0 helped:** Traced the booking path from `ServicesPage.jsx` through `POST /api/bookings` (`server/controllers/bookingController.js`) to `BookingManager` (`server/utils/BookingManager.js`) and `socketHandler.js`, identifying that `BookingManager.startSearch` was never called inside `createBooking`.
   - **Verified:** Confirmed by inspecting `server/controllers/bookingController.js` and `server/utils/BookingManager.js`, and observing in Chrome prior to the fix that online workers received no `receive_request` popup when a booking was created.
   - **Outcome:** Pinpointed why bookings remained stuck in `SEARCHING`.

2. **Fixing Worker Dispatch & Customer Status Updates (`727e69a`)**
   - **How Code0 helped:** Added `global.bookingManager.startSearch(booking._id.toString())` to `createBooking` (`server/controllers/bookingController.js`) and wired `booking_confirmed` and `no_workers_available` Socket.io handlers in `client/src/pages/user/BookingStatusPage.jsx`.
   - **Verified:** Inspected the committed diff (`727e69a`), ran `node --check` on server `.js` files and `npx vite build` on the client, and—after the subsequent Antigravity navigation/disconnect fixes—verified the full flow end-to-end in Chrome (live worker `receive_request` popup, acceptance, live customer `ASSIGNED` update without reload, and job completion to `COMPLETED`).
   - **Outcome:** Creating a booking now triggers real-time worker dispatch and updates `BookingStatusPage.jsx` live.

3. **Fixing Address Saved as Date with Form & Server Validation (`953a316`)**
   - **How Code0 helped:** Replaced the workaround that stored `scheduledDate` in `Booking.address` by adding a required `Address *` input and client-side check in `client/src/pages/user/ServicesPage.jsx`, alongside required non-empty `address` validation in `createBooking` (`server/controllers/bookingController.js`).
   - **Verified:** Inspected the committed diff (`953a316`), ran `node --check` and `npx vite build`, verified in Chrome that empty (`required`) and spaces-only (`"Please enter your address"` toast) addresses were refused by the form while a valid address (`42 MG Road, Indiranagar, Bengaluru`) persisted and rendered on `/bookings/:id` and the worker request/active job UI, and verified the server check via a direct `POST /api/bookings` with a blank address (`400 Bad Request`: `"Address is required"`).
   - **Outcome:** Bookings now validate, store, and display an explicit customer street address.

**Subsequent Bug Fixes via Antigravity (Found During Live Testing):**
- Live testing revealed two issues outside the Code0 tasks: (1) `ServicesPage.jsx` showed a static success modal instead of navigating to `/bookings/:id` and active bookings in `MyBookingsPage` (`App.jsx`) lacked a link to `/bookings/:id`; and (2) toggling worker availability called `updateUser`, which changed the `user` object reference in `AuthContext.jsx`, causing `SocketContext.jsx` (`useEffect(..., [token, user])`) to disconnect the socket and trigger `socketHandler.js` `disconnect` (`isAvailable: false` in MongoDB). Both were fixed using **Antigravity**.

### Test Results
- **Build & Syntax Checks (Passed):**
  - `npx vite build` passed (`1.08s`, `130` modules, zero errors) after the navigation and `SocketContext.jsx` fixes.
  - `node --check` passed on all 19 `.js` files under `server/`.
  - `node server.js` started cleanly with local MongoDB connected (`localhost:27017`) and Socket.io ready (`GET /api/health` returned `200 OK` on server verification).
- **Live Two-User Browser E2E Test (Passed):**
  - Tested in Chrome on `http://localhost:5173` using `Demo Worker` (`Rajesh Kumar`) and `Demo User` (`Test User`) in an isolated browser context:
    - **Address validation:** Empty and spaces-only addresses were refused by the form on `/services` (no `POST /api/bookings` sent), and a direct `POST /api/bookings` with a blank address using the demo customer returned `400 Bad Request` (`"Address is required"`).
    - **Booking & redirect:** Booking `Full Home Cleaning` with `42 MG Road, Indiranagar, Bengaluru` returned `201 Created` and redirected to `/bookings/:id` showing `SEARCHING` and the entered address.
    - **Worker online persistence & request delivery:** Worker toggled online (`PUT /api/workers/availability` → `200`), stayed connected with zero `🔴 Socket disconnected` logs, received the `NEW BOOKING REQUEST` popup, and accepted (`✓ Accept`).
    - **Live customer update & job completion:** Customer `/bookings/:id` updated live without reloading to `ASSIGNED` with `Rajesh Kumar`, ETA, and address; stepping the worker through `Start Journey` → `Mark Arrived` → `Start Work` → `Complete Job` updated the worker's `Total Jobs` (`142` → `143`) and `Recent Jobs` and updated the customer page live to `COMPLETED` (`Service Completed!`), with zero HTTP 4xx/5xx or JS console errors.
  - *(Note: Address display on `/bookings` was not checked in the final test run; in an earlier pre-fix run on `/bookings`, the entered address rendered on the resulting `CANCELLED` booking and `Track Status →` on an active `PENDING` booking navigated to `/bookings/:id`.)*
  - *(Note: An optional direct `evaluate_script` fetch to `/api/workers?category=Cleaning` was blocked by a user-configured MCP deny rule; DB online persistence was confirmed by the `200` `PUT /api/workers/availability` response, zero socket disconnects, and successful live dispatch. No automated unit/integration test suite exists.)*
