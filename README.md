# manpow-dealTracker

A deal pipeline tracker for real estate agents, built for [Track 2: Agent Deal Pipeline](https://github.com/manpow/intern-build-challenge/blob/main/tracks/02-agent-pipeline.md) in the [Manpow Intern Build Challenge](https://github.com/manpow/intern-build-challenge).

## What is included

- Daniel, Ida, and Priya demo entry points. Daniel owns the seeded deals; Priya has a read-only manager view.
- Today queue ranked by closing date, overdue next steps, missing or due-today next steps, then stale deals.
- Pipeline view across New lead, Evaluating, Offer made, Negotiating, and Under contract, with Closed and Fell through totals.
- Deal detail history, stage moves with reasons, homeowner-contact notes, dated next steps, and on-hold dates.
- Server persistence through Next.js API routes and a SQLite database; refreshing the page or opening another browser keeps changes.
- Synthetic homeowner and investor contacts, seeded from `data/properties.json` on first start.
- Priya's agent roster with each agent's live deals, stuck deals, overdue next steps, and workload status.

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

Run the logic tests with:

```bash
npm test
```

The dashboard UI lives in the Next.js App Router under [`app/`](app/), and the backend lives under [`app/api/`](app/api/) with its server code in [`lib/server/`](lib/server/).

## Backend

- On first start the server creates `data/dealflow.db` (ignored by git) and seeds 30 synthetic deals from `data/properties.json`. Set `DEALFLOW_DB_PATH` to use another file.
- Demo identity comes from the `x-demo-user` request header (`Daniel`, `Ida`, or `Priya`). The UI sends the current demo account. Unknown users get 401.
- `GET /api/deals` returns only the caller's deals for agents, and all deals for Priya. `POST /api/deals` creates a lead for an agent.
- `GET /api/deals/:id` returns one visible deal. `PATCH /api/deals/:id` takes `{ "action": ... }`:
  - `next-step`, `details`, `log-contact`, `move-stage`, `hold`, `remove-hold`, `close`
- The server checks permissions and workflow rules on every request. Priya is read-only. Agents edit only their own deals. Backward moves and fall-through need a reason. A stage move needs a saved next-step date. Closed deals are read-only. Notes are created on the server with author, stage, type, and timestamp.
- Stage transition rules come from [`logic.js`](logic.js), which the API imports.
- Tests: `tests/logic.test.js` covers the deal rules, and `tests/backend.test.js` covers permissions, seeding, actions, and validation against an in-memory database.

## Core rules

- Stale thresholds are 2 days for New lead, 5 for Evaluating, 3 for Offer made, 3 for Negotiating, and 7 for Under contract.
- Only homeowner contact resets the stale clock. On hold pauses stale warnings until its return date, while closing flags remain visible.
- Offer amount is used for value when present; otherwise list price. Closed and Fell through are reported separately.
- Live deals require a dated next step before a stage move. Backward moves and fall-through require a reason.

## Known limitations

Persistence uses a local SQLite file, so it works on one server and is not shared between separate deployments or durable on serverless hosting. For deployment, move the store to a hosted Postgres database and set `DATABASE_URL`, or run the app on a host with a persistent disk. Authentication is a demo user header, not real login. Ida has an account entry point but no seeded deals yet, matching the handoff's decision to generate her data later. Message sync, photos, configurable stale limits, and follow-up drafting are deferred.
