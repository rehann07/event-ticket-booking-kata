# Event Ticket Booking System (TDD Kata)

A full-stack Event Ticket Booking System built using strict **Red-Green-Refactor** Test-Driven Development (TDD). Users can register, log in with JWT authentication, browse and search upcoming events, book tickets with seat validation, and manage or cancel their bookings before an event starts. Admin users can create, update, delete, and add seats to events.

---

## Architecture & Tech Stack

### Backend (`backend/`)
- **Runtime & Framework:** Node.js, TypeScript, Express 5
- **Database & ORM:** SQLite (`backend/dev.db`) via Prisma 8 (`@prisma/orm-sqlite`, contract defined in `backend/src/prisma/contract.prisma`)
- **Authentication & Validation:** `bcryptjs`, `jsonwebtoken` (JWT), `zod`
- **Testing:** Vitest + Supertest (`backend/tests/`)

### Frontend (`frontend/`)
- **Framework & Styling:** React 19, TypeScript, Vite 8, Tailwind CSS v4
- **Testing & Linting:** Vitest (`jsdom`), React Testing Library, `@testing-library/user-event`, `oxlint`

### Key Implemented Features & Business Rules
- **Authentication & RBAC:**
  - `POST /api/auth/register` & `POST /api/auth/login` with bcrypt password hashing and JWT bearer tokens.
  - `ADMIN` role enforcement via `requireAuth` and `requireAdmin` middleware for event creation, update, deletion, and seat expansion.
- **Event Management & Search:**
  - `GET /api/events` returns upcoming events (`startsAt > now`).
  - `GET /api/events/search` filters by `q`, `name`, `venue`, `category`, price range (`minPrice`, `maxPrice`), and date range (`from`, `to`).
  - `POST /api/events`, `PUT /api/events/:id` (including `404` on missing events), `DELETE /api/events/:id`, and `POST /api/events/:id/add-seats`.
  - Unique `eventCode` enforcement on both creation and update, plus input validation for dates, prices, and seat counts.
- **Bookings & Cancellation:**
  - `POST /api/events/:id/book` (and `POST /api/bookings`), `GET /api/bookings/me`, and `POST /api/bookings/:id/cancel`.
  - Enforces whole-number ticket counts (`>= 1`), prevents booking past/started events or exceeding `seatsAvailable`, snapshots `totalPrice = ticketPrice * tickets`, and allows owner-only pre-start cancellation that restores seats and blocks double cancellation.
- **Frontend SPA:**
  - Login and registration forms, event search (by name, venue, category, or event code), disabled `Book Tickets` button when sold out or started, `My Bookings` list hiding `Cancel Booking` once an event has started, and `ADMIN` controls to create, edit, delete, and add seats to events.

---

## Local Setup & Running Locally

### Prerequisites
- Node.js (v22+ recommended, with experimental SQLite support used by Prisma 8 SQLite runtime)
- npm

### 1. Backend Setup (`backend/`)

```powershell
cd backend
npm install
Copy-Item .env.example .env
```

Default `backend/.env`:
```env
DATABASE_URL="./dev.db"
```
*(Optional: set `JWT_SECRET` and `PORT` in `backend/.env`; defaults are `PORT=3000` and a development JWT fallback.)*

If initializing a fresh SQLite database from the Prisma 8 contract:
```powershell
npx prisma contract emit
npx prisma migrate dev
```

Start the backend API server (runs on `http://localhost:3000`):
```powershell
npx tsx src/server.ts
```

Verify backend TypeScript types and tests:
```powershell
npx tsc --noEmit
npm test
```

### 2. Frontend Setup (`frontend/`)

In a new terminal:
```powershell
cd frontend
npm install
npm run dev
```

The Vite dev server runs on `http://localhost:5173` by default and connects to `VITE_API_URL` (defaults to `http://localhost:3000`).

Verify frontend tests, linter, and production build:
```powershell
npx vitest run
npm run lint
npm run build
```

---

## Screenshots

> Add screenshots of the running application here (e.g., saved under `docs/screenshots/` and committed) before final review:

1. **Authentication & Event Dashboard**
   - `![Event Dashboard and Search](docs/screenshots/dashboard.png)` *(capture login/register forms, search bar, and upcoming events grid)*
2. **Ticket Booking & My Bookings**
   - `![Ticket Booking and My Bookings](docs/screenshots/bookings.png)` *(capture booking confirmation, seat count update, and My Bookings cancellation state)*
3. **Admin Event Management**
   - `![Admin Event Controls](docs/screenshots/admin-controls.png)` *(capture Admin logged in with Create Event, Edit Event, Add Seats, and Delete controls)*

---

## My AI Usage

### Which AI Tools Were Used
- **Gemini** (in **Antigravity** IDE agentic workflow)

### How They Were Used
- **Strict Red-Green-Refactor TDD Execution:** Used AI to draft failing unit, integration (Supertest), and UI (React Testing Library) tests first for each vertical slice, verify the RED failure output, implement the minimal code to reach GREEN, and refactor shared helpers (such as `EventService.validateEventFields`, `BookingService` helpers, `bookingApi.ts`, `filterEvents.ts`, `eventStatus.ts`, `authStorage.ts`, and `EventFiltersBar.tsx`).
- **Debugging & Type Safety:** Used AI to diagnose Prisma 8 SQLite ORM contract queries, TypeScript strict-mode flags (`exactOptionalPropertyTypes`, `noUncheckedIndexedAccess`), Vitest/jsdom testing setup, and `oxlint` Fast Refresh rules.
- **Specification Auditing:** Used AI to audit every backend endpoint, RBAC rule, business constraint, and frontend interaction against the TDD Kata requirements and catch integration mismatches (such as aligning payload fields and guarding non-cancellable started bookings).

### Reflection on How AI Impacted My Workflow
- Working in small, test-first slices kept AI-generated edits tightly scoped and verifiable—every change had to pass `vitest`, `tsc`, `oxlint`, and `vite build` before moving forward.
- Reviewing AI diffs and git history carefully remained essential: strict verification caught edge cases (such as `404` handling on missing event updates, payload field mismatches between frontend and backend, and keeping commit messages/co-authorship trailers consistent).

---

## Test Report

All automated checks were run after the final implementation and refactoring commits:

### Backend (`D:\Incubyte Assesment\backend`)
- **`npx tsc --noEmit`**: **Passed** (0 errors)
- **`npm test` (`vitest run`)**: **Passed** — **6 test files, 25 tests passed**
  - `tests/eventService.test.ts` — 2 passed
  - `tests/bookingService.test.ts` — 9 passed
  - `tests/auth.test.ts` — 2 passed
  - `tests/api.test.ts` — 4 passed
  - `tests/specBookings.test.ts` — 2 passed
  - `tests/eventsRbacSearch.test.ts` — 6 passed

### Frontend (`D:\Incubyte Assesment\frontend`)
- **`npx vitest run`**: **Passed** — **1 test file (`src/App.test.tsx`), 14 tests passed**
- **`npm run lint` (`oxlint`)**: **Passed** — **0 warnings, 0 errors** (10 files checked)
- **`npm run build` (`tsc -b && vite build`)**: **Passed** — built production bundle in `frontend/dist/`
