# OnboardLink

![Node.js](https://img.shields.io/badge/Node.js-22-green?logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/Express-4-lightgrey)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-pg%20pool-blue?logo=postgresql&logoColor=white)
![EJS](https://img.shields.io/badge/EJS-SSR-red)
![Tailwind](https://img.shields.io/badge/Tailwind-CDN-38bdf8?logo=tailwindcss&logoColor=white)
![JWT](https://img.shields.io/badge/JWT-Auth-purple)
![Tests](https://img.shields.io/badge/Tests-node--test-brightgreen)

**One link replaces the Drive folder, the Google Doc, and 14 DM threads your new clients get lost in.**

OnboardLink is a multi-tenant client-onboarding platform for solo agencies and freelancers. Each client gets one unguessable link — `/w/:token` — with the agency's branding, a JSON-driven checklist (questions, asset links, acknowledgments, deposit button), live progress, and one-tap submission. Agencies get a JWT-protected admin view of every submission, plus a reliable email notification queued through a database outbox.

> 📸 _TODO: drop a 30s demo GIF here (client form → submit → admin "Sent" badge)._
> 📸 _TODO: screenshot of `/admin/submissions` showing the submission cards and status pills._

## 🔗 Live Demo & Credentials

- **Live demo:** https://onboardlink-cv.onrender.com
- **Demo client page:** https://onboardlink-cv.onrender.com/w/bloom-and-co-onboarding
- **Admin:** `/login`

| Role | Email | Password |
|---|---|---|
| Platform admin (seeded) | `admin@demo.com` | `password123` |

…or skip typing entirely: the sign-in page has a one-click **Demo login** button pre-filled with these credentials.

⚠️ Demo-only credentials and tokens. Rotate the admin password (see Deployment) before any real use.

The admin workspace is seeded with sample agencies and clients so the dashboard shows a populated, working system — submit the client form above and your own entry appears at the top, with its email notification flipping from **Pending** to **Sent** within seconds.

## ✨ Features

- **Dynamic form engine** — every checklist is `steps_json` in Postgres; zero hardcoded fields. Six step types: `task`, `short_text`, `long_text`, `link` (paste-a-link or preset), `acknowledge`, `deposit`.
- **Tokenized client pages** — no client accounts; one unguessable token per page, agency branding (logo + accent color) per tenant.
- **Live progress bar** as the client types/checks; answers are stored keyed by human-readable step titles and the page flips to `submitted`.
- **JWT admin** — bcrypt password verification, httpOnly + `SameSite=Lax` cookies (or `Authorization: Bearer` for API clients), role-based guard (`admin` / `agency_owner`).
- **Outbox email notifications** — submissions insert an `email_jobs` row; a background worker delivers it with retries (details below).
- **Zero-config local dev** — no Postgres? The store falls back to a seeded in-memory fixture with identical behaviour.

## 🧱 Tech Stack

| Layer | Choice |
|---|---|
| Runtime | Node.js ≥ 22, **ESM throughout** (`import`/`export`, no CommonJS, no TypeScript) |
| HTTP | Express 4 |
| Database | PostgreSQL via `pg` pool (raw SQL; in-memory fixture fallback) |
| Views | EJS server-side rendering + Tailwind CSS (CDN) |
| Auth | `jsonwebtoken` + `bcrypt` + `cookie-parser` |
| Tests | Node's built-in test runner (`node --test`), no test-framework dependency |

## 🏗️ Architecture & Senior Decisions

```
Route → Controller → Service → Repository → DTO → View
```

- **Strict MVC separation** — controllers only translate HTTP ↔ service calls (zero business logic, zero SQL); services own the rules; the repository (`src/repositories/store.js`) owns all SQL *and* the in-memory fallback.
- **DTOs as a security boundary** — `pageDTO` whitelists exactly what a public page may see (tokens and emails never leave the server) and normalizes step types (`text→short_text`, `button→deposit`, …) in one place.
- **Database Outbox Pattern** — `processSubmission` never calls an email API inline. It inserts an `email_jobs` row (`pending`) in the same flow; a worker polls every 10s, sends, and marks `sent` — or retries as `pending` until 3 attempts, then `failed`. A crash between submit and send loses nothing.
- **Dual-storage mode** — `DATABASE_URL` set → real Postgres; unset → seeded in-memory fixture. Same repository interface, so local dev needs zero setup and tests run anywhere.
- **Role-based JWT auth** — `authenticateToken` (cookie or Bearer) + `requireRole('admin')` guarding all of `/admin/*`; browsers get redirected to `/login`, APIs get `401/403` JSON.
- **Deliberate simplicity** — no ORM, no build step, no framework-of-the-week: `pg`, EJS, and Node's stdlib carry the whole app.

### Flow

```mermaid
sequenceDiagram
    autonumber
    participant C as Client (browser)
    participant A as Express routes/controllers
    participant S as Services (page / auth / email)
    participant DB as PostgreSQL via pg<br/>(in-memory fixture locally)
    participant W as Outbox worker (10s poll)
    participant M as Email provider<br/>(simulated Resend in demo)

    C->>A: GET /w/:token
    A->>S: getPublicPage(token)
    S->>DB: fetch page + agency by token
    DB-->>S: steps_json, status
    S-->>A: DTO — tokens/emails stripped
    A-->>C: Branded EJS form with live progress bar

    C->>A: POST /api/submit/:token (step_0…step_N, checkboxes)
    A->>S: processSubmission(token, formData)
    S->>DB: Map fields to titles → INSERT submission, status = submitted
    S->>DB: INSERT email_jobs (pending) — Outbox
    S-->>A: { clientName, agencyName }
    A-->>C: Success page

    W->>DB: SELECT pending jobs (attempts < 3)
    W->>M: Send email from payload { to, clientName, pageId }
    M-->>W: ok / error
    W->>DB: mark sent — or attempts+1, failed at 3
```

### Project structure

```
server.js                    entrypoint (.env, listen, optional worker)
src/
  app.js                     Express wiring (cookie-parser, JSON, routes)
  config/                    db.js (lazy pg Pool) · jwt.js (signing secret)
  routes/                    publicRoutes · authRoutes · adminRoutes
  controllers/               home · page · auth · admin  (traffic cops only)
  services/                  pageService · authService · emailService (queue only)
  repositories/store.js      ALL SQL + in-memory fixture fallback
  dto/pageDTO.js             public-response whitelisting + type aliases
  middlewares/               asyncHandler · errorHandler · authMiddleware
  workers/emailWorker.js     outbox poller (send logic isolated in sendEmail)
  templates/defaultTemplate.js   starter steps_json
  db/                        schema.sql · seed.sql
  views/                     client-form · success · login · admin-submissions · error
test/                        session1–5: DTO, forms, submit, auth, outbox worker
```

## 🚀 Local Setup

**Prerequisites:** Node.js ≥ 22 and npm. Postgres is optional locally.

```sh
git clone <your-repo-url> onboardlink
cd onboardlink
npm install
cp .env.example .env        # Windows: copy .env.example .env
npm run dev                 # or: npm start
```

Then open:

- Client demo form → http://localhost:3000/w/bloom-and-co-onboarding
- Admin → http://localhost:3000/login (`admin@demo.com` / `password123`)
- Health check → http://localhost:3000/health

No `DATABASE_URL`? You're done — the seeded fixture serves the demo agency, client, and admin. To watch the outbox worker deliver within ~10s of a submission, restart with the worker on:

```sh
# .env: RUN_WORKER=true   (Windows PowerShell: $env:RUN_WORKER='true'; npm run dev)
```

Run the test suite (17 tests, no database needed):

```sh
npm test
```

### Using real Postgres locally / hosted

1. Create a database (Render, Supabase, Neon, or local Postgres).
2. Run `src/db/schema.sql`, then `src/db/seed.sql` (demo agency + client + admin).
3. Set `DATABASE_URL` in `.env` (plus `DATABASE_SSL=true` if your host requires SSL, e.g. Neon).

### Environment variables

| Variable | Required | Purpose |
|---|---|---|
| `PORT` | no (default 3000) | HTTP port (Render sets this automatically) |
| `DATABASE_URL` | for production | Postgres connection string; unset → in-memory fixture |
| `DATABASE_SSL` | Neon/external hosts | `true` to enable TLS for the pg pool |
| `JWT_SECRET` | **production** | Signing secret; generate: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
| `NODE_ENV` | production | `production` enables Secure cookies and *requires* `JWT_SECRET` |
| `RUN_WORKER` | production | `true` starts the outbox email poller alongside the server |
| `ADMIN_EMAIL` | no | Fallback notification recipient (`admin@demo.com`) |

## 🛣️ Routes

| Method & path | Purpose |
|---|---|
| `GET /w/:token` | Public client checklist (DTO-sanitized) |
| `POST /api/submit/:token` | Submit answers → `submissions` + outbox job → success page |
| `GET /login` · `POST /api/auth/login` · `POST /logout` | JWT session (cookie for browsers, `{ token }` JSON for API clients) |
| `GET /admin/submissions` | Admin-only (`admin` role): submissions + Email Status |
| `GET /health` | `{ status: 'ok', db: 'postgres' \| 'seed-fixture' }` |

## ☁️ Deployment Checklist (Render + Neon/Supabase, ~5 steps)

1. **Database** — create a Postgres DB on Neon or Supabase; run `src/db/schema.sql` then `src/db/seed.sql` in its SQL editor.
2. **Web service** — Render → New Web Service → connect this repo; runtime Node, **build:** `npm install`, **start:** `npm start`.
3. **Environment** — set `DATABASE_URL` (Neon connection string), `DATABASE_SSL=true`, `JWT_SECRET` (generated above), `NODE_ENV=production`, `RUN_WORKER=true`, `ADMIN_EMAIL=<your inbox>`.
4. **Secure the seed** — replace the demo admin password: generate a hash with `node --input-type=module -e "import bcrypt from 'bcrypt'; console.log(await bcrypt.hash('YOUR_PASSWORD', 10))"` and `UPDATE users SET password_hash = '<hash>' WHERE email = 'admin@demo.com';`
5. **Verify end-to-end** — open `/health`, log in at `/login`, submit the demo client form at `/w/bloom-and-co-onboarding`, then confirm the submission appears in `/admin/submissions` with Email Status flipping to **Sent** within ~10 seconds. Replace the Live Demo placeholder link at the top of this README.

## 📝 Production notes (honest limitations)

- Email delivery is **simulated** (`console.log` in `workers/emailWorker.js#sendEmail`) — swap in the Resend SDK/fetch there; outbox bookkeeping is unchanged.
- The poller is a single-process `setInterval` — before running multiple instances, claim jobs with `SELECT … FOR UPDATE SKIP LOCKED`.
- Submission + status + outbox insert are sequential awaits, not yet one DB transaction.
- Seeded demo tokens/password are intentionally obvious — never ship them to a real client.

## 🧪 Build journey

Built session-by-session in ~1-hour slices: skeleton + schema → dynamic form engine → submission flow + admin verification → JWT/RBAC auth → Database Outbox depth feature. Design rationale lives in the source comments and `ONBOARDLINK-PLAN.md`.
