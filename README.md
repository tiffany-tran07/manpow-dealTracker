# manpow-dealTracker

A deal pipeline tracker for real estate agents, built for [Track 2: Agent Deal Pipeline](https://github.com/manpow/intern-build-challenge/blob/main/tracks/02-agent-pipeline.md) in the [Manpow Intern Build Challenge](https://github.com/manpow/intern-build-challenge).

## What is included

- Daniel, Ida, and Priya demo entry points. Daniel owns the seeded deals; Priya has a read-only manager view.
- Today queue ranked by closing date, overdue next steps, missing or due-today next steps, then stale deals.
- Pipeline view across New lead, Evaluating, Offer made, Negotiating, and Under contract, with Closed and Fell through totals.
- Deal detail history, stage moves with reasons, homeowner-contact notes, dated next steps, and on-hold dates.
- Notes can be typed, dictated with speech-to-text, or attached with a camera photo. Photos are compressed and saved with the note.
- Server persistence through Next.js API routes and a SQLite database; refreshing the page or opening another browser keeps changes.
- Homeowner and investor names on each deal open contact details and related deals. Phone and email can be added to a deal.
- Priya's agent roster with each agent's live deals, stuck deals, overdue next steps, and workload status.

## Demo accounts

| Account | Role | Email | Password |
| --- | --- | --- | --- |
| Daniel | Agent | `daniel@porchlight.demo` | `porchlight-daniel` |
| Ida | Agent | `ida@porchlight.demo` | `porchlight-ida` |
| Priya | Manager (read-only) | `priya@porchlight.demo` | `porchlight-priya` |

The login screen lists these accounts; click one to fill in its details. Use **Sign out** in the top bar to switch accounts.

## Run locally

Requires Node.js 22.5 or newer (the backend uses the built-in `node:sqlite` module).

Install dependencies and start the Next.js app in development mode:

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

For a production build:

```bash
npm run build
npm start
```

The production build goes to `.next-build`, not `.next`. You can run it while `npm run dev` is running without breaking the dev server.

Run the tests with:

```bash
npm test
```

## Project structure

```
app/                  Next.js App Router: page shell, global CSS, API routes
  api/deals/          GET/POST /api/deals, GET/PATCH /api/deals/:id
components/           React UI
  views/              One file per screen (Overview, Deals, Pipeline, Manager, Agents, Homes)
  drawers/            Deal, contact, and New lead drawers
lib/
  logic.js            Deal rules: stages, stale limits, Today order, stage moves (the only copy)
  format.js           Date and currency helpers
  demo-data.js        Demo accounts and synthetic contacts
  api-client.js, use-deals.js, use-intro-animation.js   Browser-side helpers
  server/             SQLite schema and seed, request handling, permissions
public/               Static landing page (/landing.html) and shared color tokens
data/properties.json  Seed properties
tests/                Rule and backend tests (node:test)
```

## Backend

- On first start the server creates `data/dealflow.db` (ignored by git) and seeds 30 synthetic deals from `data/properties.json`. Set `DEALFLOW_DB_PATH` to use another file.
- Sign in at `/` with email and password. `POST /api/session` checks the password against a scrypt hash in the `users` table and sets a signed, HTTP-only session cookie (7 days). `GET /api/session` returns the signed-in user; `DELETE /api/session` signs out. Every deals request is identified by that cookie; requests without a valid session get 401.
- Set `SESSION_SECRET` in production. Without it the server makes a random secret at startup, so a restart signs everyone out.
- `GET /api/deals` returns only the caller's deals for agents, and all deals for Priya. `POST /api/deals` creates a lead for an agent.
- `GET /api/deals/:id` returns one visible deal. `PATCH /api/deals/:id` takes `{ "action": ... }`:
  - `next-step`, `details`, `log-contact`, `move-stage`, `hold`, `remove-hold`, `close`
- The server checks permissions and workflow rules on every request. Priya is read-only. Agents edit only their own deals. Backward moves and fall-through need a reason. A stage move needs a saved next-step date. Closed deals are read-only. Notes are created on the server with author, stage, type, and timestamp.
- All deal rules come from [`lib/logic.js`](lib/logic.js), which the UI, the API, and the database seed import.
- Tests: `tests/logic.test.js` covers the deal rules, and `tests/backend.test.js` covers permissions, seeding, actions, and validation against an in-memory database.

## Core rules

- Stale thresholds are 2 days for New lead, 5 for Evaluating, 3 for Offer made, 3 for Negotiating, and 7 for Under contract.
- Only homeowner contact resets the stale clock. On hold pauses stale warnings until its return date, while closing flags remain visible.
- Offer amount is used for value when present; otherwise list price. Closed and Fell through are reported separately.
- Live deals require a dated next step before a stage move. Backward moves and fall-through require a reason.

## Known limitations

Persistence uses a local SQLite file, so it works on one server and is not shared between separate deployments or durable on serverless hosting. For deployment, move the store to a hosted Postgres database and set `DATABASE_URL`, or run the app on a host with a persistent disk. Sign-in uses fixed demo passwords shown on the login screen; there is no sign-up, password reset, or rate limiting. Ida has an account entry point but no seeded deals yet, matching the handoff's decision to generate her data later. Voice-to-text uses the browser SpeechRecognition API, which works best in Chrome and Edge and may need an internet connection. Note photos are compressed JPEG images stored in the local SQLite file. Message sync, configurable stale limits, and follow-up drafting are deferred.
