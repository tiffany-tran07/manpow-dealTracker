# manpow-dealTracker

A deal pipeline tracker for real estate agents, built for [Track 2: Agent Deal Pipeline](https://github.com/manpow/intern-build-challenge/blob/main/tracks/02-agent-pipeline.md) in the [Manpow Intern Build Challenge](https://github.com/manpow/intern-build-challenge).

**Live app:** https://manpow-dealtracker-production.up.railway.app/ (sign in with a [demo account](#demo-accounts))
**Video walkthrough:** TODO
**Logs:** [Decision log](DECISION_LOG.md) · [AI log](AI_LOG.md)

## The problem

Daniel manages about 30 homeowner deals across spreadsheets, texts and sticky notes, so follow-ups slip, and his manager Priya cannot see status without asking. Porchlight shows Daniel what needs attention today and lets Priya read the pipeline and each deal's history herself.

## Try the core flow

1. Sign in as Daniel, close the morning brief and open an overdue deal.
2. Log a homeowner contact with a note.
3. Set the next step and its date.
4. Move the deal to the next stage.
5. Refresh, then sign in as Priya and open the same deal to see the change and its history.

## What is included

- Daniel and Ida each have seeded deal pipelines; Priya has a read-only manager view across both agents.
- Today queue ranked by closing date, overdue next steps, missing or due-today next steps, then stale deals.
- Deals by stage across New lead, Evaluating, Offer made, Negotiating, and Under contract, with Closed and Fell through totals.
- Deal detail history, stage moves with reasons, homeowner-contact notes, dated next steps, and on-hold dates.
- Notes can be typed, dictated with speech-to-text, or attached with a camera photo. Photos are compressed and saved with the note.
- Server persistence through Next.js API routes and a SQLite database; refreshing the page or opening another browser keeps changes.
- Homeowner and investor names on each deal open contact details and related deals. Phone and email can be added to a deal.
- Priya's manager screen: agent workload, stuck deals, an alert above 10 overdue next steps, and count, value and average days by stage.
- An Agents screen for searching, filtering and sorting each agent's deals. Deal and property searches can be sorted too.

## Decisions

**Stages:** New lead, Evaluating, Offer made, Negotiating, Under contract, then Closed or Fell through. Each live stage is a different job for the agent (reach the seller, value the house, wait on an answer, agree terms, get to closing), so each needs its own follow-up pace. Closed and Fell through are kept apart so lost deals do not count as pipeline value.

**Stale:** it depends on the stage. It is the number of days without homeowner contact: New lead 2, Evaluating 5, Offer made 3, Negotiating 3, Under contract 7. New leads cool fastest and an open offer or negotiation cannot sit long, while evaluation and contract work take longer. Deals on hold or waiting on a reply are not marked stale.

**What Daniel sees first:** a short morning brief (once a day), then Today: a checklist ordered by closing today or passed, overdue, due today, closing within 7 days, missing next step, then stale. Next up and a calendar sit beside it.

**What Priya needs:** a read-only dashboard rather than alerts. It shows team totals, each agent's workload, the stuck deals (stale, overdue or past closing), an alert when one agent has more than 10 overdue next steps, and count, value and average days in stage. Any deal opens to its full history, so she does not have to ask.

## Demo accounts

| Account | Role | Email | Password |
| --- | --- | --- | --- |
| Daniel | Agent | `daniel@porchlight.demo` | `porchlight-daniel` |
| Ida | Agent | `ida@porchlight.demo` | `porchlight-ida` |
| Priya | Manager (read-only) | `priya@porchlight.demo` | `porchlight-priya` |

The login screen lists these accounts; click one to fill in its details. Use **Sign out** in the top bar to switch accounts.

## Architecture

Next.js (App Router) with API routes, React, and SQLite through Node's `node:sqlite`, hosted on Railway with the database on a persistent volume. All deal rules are plain functions in `lib/logic.js`. The server checks each request: agents can change only their own deals, and Priya cannot change anything.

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

- On first start the server creates `data/dealflow.db` (ignored by git) and seeds 30 deals for Daniel plus 10 live deals for Ida from `data/properties.json`. Existing databases receive Ida's missing seed deals on their next startup. Set `DEALFLOW_DB_PATH` to use another file.
- Sign in at `/` with email and password. `POST /api/session` checks the password against a scrypt hash in the `users` table and sets a signed, HTTP-only session cookie (7 days). `GET /api/session` returns the signed-in user; `DELETE /api/session` signs out. Every deals request is identified by that cookie; requests without a valid session get 401.
- Set `SESSION_SECRET` in production. Without it the server makes a random secret at startup, so a restart signs everyone out.
- `GET /api/deals` returns only the caller's deals for agents, and all deals for Priya. `POST /api/deals` creates a lead for an agent.
- `GET /api/deals/:id` returns one visible deal. `PATCH /api/deals/:id` takes `{ "action": ... }`:
  - `next-step`, `details`, `log-contact`, `move-stage`, `hold`, `remove-hold`, `close`
- The server checks permissions and workflow rules on every request. Priya is read-only. Agents edit only their own deals. Backward moves and fall-through need a reason. A stage move needs a saved next-step date. Closed deals are read-only. Notes are created on the server with author, stage, type, and timestamp.
- All deal rules come from [`lib/logic.js`](lib/logic.js), which the UI, the API, and the database seed import.
- Tests: `tests/logic.test.js` covers the deal rules, and `tests/backend.test.js` covers permissions, seeding, actions, and validation against an in-memory database.

## Deployment

On Railway, mount a volume at `/data` and set these variables: `DEALFLOW_DB_PATH` (`/data/dealflow.db`), `SESSION_SECRET` and `RAILPACK_NODE_VERSION` (`24`).

## AI usage

See the [AI log](AI_LOG.md).

## Core rules

- Stale thresholds are 2 days for New lead, 5 for Evaluating, 3 for Offer made, 3 for Negotiating, and 7 for Under contract.
- Only homeowner contact resets the stale clock. On hold pauses stale warnings until its return date, while closing flags remain visible.
- Offer amount is used for value when present; otherwise list price. Closed and Fell through are reported separately.
- Live deals require a dated next step before a stage move. Backward moves and fall-through require a reason.

## Known limitations

Persistence uses a local SQLite file, so it works on one server and is not shared between separate deployments or durable on serverless hosting. To deploy, run the app on a host with a persistent disk and point `DEALFLOW_DB_PATH` at a file on that disk, so data survives redeploys. There is no hosted-database support yet. Sign-in uses fixed demo passwords shown on the login screen; there is no sign-up, password reset, or rate limiting. Voice-to-text uses the browser SpeechRecognition API, which works best in Chrome and Edge and may need an internet connection. Note photos are compressed JPEG images stored in the local SQLite file. Anyone with the public demo logins can change the live data. Seed dates are set when the database is first created, so demo deals grow more overdue over time. Message sync, configurable stale limits, and follow-up drafting are deferred.
