# Agent Deal Pipeline

Porchlight is a deal pipeline for real estate agents that prevents missed follow-ups and gives managers a clear view of every live deal.

**Live URL:** https://manpow-dealtracker-production.up.railway.app/  
**Track:** [Track 2: Agent Deal Pipeline](https://github.com/manpow/intern-build-challenge/blob/main/tracks/02-agent-pipeline.md)  
**Video walkthrough:** TODO

## The problem

Daniel manages about 30 homeowner deals across spreadsheets, text messages and sticky notes, so follow-ups slip, and his manager Priya cannot see status without asking. Porchlight shows Daniel what needs attention today and lets Priya read the pipeline and each deal's history without a status meeting.

## What I built

### Try the core flow

Sign in with a demo account (the login screen lists them; click one to fill in its details).

| Account | Role | Email | Password |
| --- | --- | --- | --- |
| Daniel | Agent | `daniel@porchlight.demo` | `porchlight-daniel` |
| Ida | Agent | `ida@porchlight.demo` | `porchlight-ida` |
| Priya | Manager (read-only) | `priya@porchlight.demo` | `porchlight-priya` |

1. Sign in as Daniel, close the morning brief and open an overdue deal.
2. Log a homeowner contact with a note. It is stamped with the date, time, author and stage.
3. Set the next step and its date.
4. Move the deal forward. A stage move needs a saved next-step date.
5. Refresh, sign out, sign in as Priya and open the same deal to see the update and its history.

### The rest of the app

- **Today:** a once-a-day briefing, then a Ready / Waiting checklist, a Next up card and a calendar of closings and next steps.
- **Stage view:** Deals by stage shows the five live stages, with Closed and Fell through totaled separately.
- **Search:** All deals has search, filters and sorting. Properties and Priya's Agents screen can be searched and sorted too.
- **New lead:** only the homeowner name is required. It starts in New lead.
- **Contacts:** homeowner and investor names open their phone, email and related deals. A red dot marks a missing phone and email.
- **Notes:** typed, dictated with speech-to-text, or with a photo.
- **Needs attention:** labels such as Overdue, Due today, No next step, Stale and Closing appear on the deal. A deal can be marked as waiting on a reply or put on hold.
- **Manager:** team totals, each agent's workload, stuck deals, value and average days by stage, and an alert when one agent has more than 10 overdue next steps.

### Stage model

New lead → Evaluating → Offer made → Negotiating → Under contract → Closed, or Fell through.

| Move | Allowed | Reason |
| --- | --- | --- |
| Forward | One stage at a time; Offer made can also skip to Under contract | Not needed |
| Backward | One stage back, or from any later stage to Evaluating | Required |
| Fall through | From any live stage | Required |
| Revival | Fell through to New lead | Not needed |
| Close | From any live stage, with a closing date | Not needed |

Closed is final. Each move adds a history entry with the author, time and any reason, and earlier entries are kept.

## Key decisions

The full reasoning is in the [decision log](logs/DECISION_LOG.md). The top three:

1. **Fit Daniel's workflow** instead of reshaping it, and keep the first release small.
2. **A short pipeline with explicit exceptions:** five live stages plus back moves, fall-through, revival and On hold, not a stage for every situation.
3. **Rules in one place, checked on the server,** so the screens and the API cannot disagree.

The rules that follow from them:

- **Stale:** days without homeowner contact: New lead 2, Evaluating 5, Offer made 3, Negotiating 3, Under contract 7. Only logged homeowner contact resets the clock.
- **Stuck:** a live deal that is stale, overdue or past its closing date.
- **Value:** the offer amount if there is one, otherwise list price.
- **On hold:** pauses stale warnings until the return date. Closing flags stay, because a closing date does not move when a deal is paused.
- **Today order:** closing today or passed, overdue (oldest first), due today, closing within 7 days, missing next step, then stale.

## Architecture

- **Stack:** Next.js (App Router) and React, with API routes and plain CSS.
- **Database:** SQLite through Node's built-in `node:sqlite`. It gives real persistence with no extra service.
- **Hosting:** one Railway instance with a persistent volume. Vercel was not used because it has no persistent disk for SQLite.
- **Monthly cost at this scale:** about $0 within the Free plan's credit, or $5 on the Hobby plan.

```
Browser (React) → Next.js API routes → lib/server (session and permissions) → SQLite on the volume
                                        lib/logic.js (deal rules, also used by the UI)
```

**Permissions** are enforced by the server, not by the database: SQLite has no per-user permissions. Every deals request is identified by a signed session cookie. Agents can read and edit only their own deals and contacts. Priya can read everything, and every write from Priya is refused.

The stage, stale, hold, ranking, total, alert and permission rules are pure functions in [`lib/logic.js`](lib/logic.js). The server also checks who can write in [`lib/server/service.js`](lib/server/service.js).

### Project structure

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
public/               Paintings and shared color tokens
data/properties.json  Seed properties
tests/                Rule and backend tests (node:test)
```

### Backend

- On first start the server creates `data/dealflow.db` (ignored by git) and seeds 30 deals for Daniel plus 10 live deals for Ida from `data/properties.json`. Existing databases receive Ida's missing seed deals on their next startup. Set `DEALFLOW_DB_PATH` to use another file.
- Sign in at `/` with email and password. `POST /api/session` checks the password against a scrypt hash in the `users` table and sets a signed, HTTP-only session cookie (7 days). `GET /api/session` returns the signed-in user; `DELETE /api/session` signs out. Every deals request is identified by that cookie; requests without a valid session get 401.
- Set `SESSION_SECRET` in production. Without it the server makes a random secret at startup, so a restart signs everyone out.
- `GET /api/deals` returns only the caller's deals for agents, and all deals for Priya. `POST /api/deals` creates a lead for an agent.
- `GET /api/deals/:id` returns one visible deal. `PATCH /api/deals/:id` takes `{ "action": ... }`:
  - `next-step`, `details`, `log-contact`, `add-note`, `update-contact`, `move-stage`, `wait-for-response`, `response-received`, `hold`, `remove-hold`, `close`
- The server checks permissions and workflow rules on every request. Priya is read-only. Agents edit only their own deals. Backward moves and fall-through need a reason. A stage move needs a saved next-step date. Closed deals are read-only, except that the owning agent can still add notes and update contacts. Notes are created on the server with author, stage, type, and timestamp.
- All deal rules come from [`lib/logic.js`](lib/logic.js), which the UI, the API, and the database seed import.

### Deployment

On Railway, mount a volume at `/data` and set these variables: `DEALFLOW_DB_PATH` (`/data/dealflow.db`), `SESSION_SECRET` and `RAILPACK_NODE_VERSION` (`24`).

## Running locally

Requires Node.js 22.5 or newer.

```bash
git clone https://github.com/tiffany-tran07/manpow-dealTracker.git
cd manpow-dealTracker
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). No environment variables are required locally. Two are optional:

- `DEALFLOW_DB_PATH`: where the database file lives.
- `SESSION_SECRET`: keeps sign-ins valid across restarts. Set it in production.

For a production build, run `npm run build` and then `npm start`. The build goes to `.next-build`, so it does not disturb a running dev server.

## Tests

```bash
npm test
```

`tests/logic.test.js` covers the rules and `tests/backend.test.js` covers the server against an in-memory database. Together they cover:

- stage moves, required reasons, fall-through and revival
- stale-day boundaries for every stage and homeowner contact resetting the clock
- on hold and waiting on a reply, including when a closing is near
- value totals
- Today ranking
- the more-than-10-overdue alert
- Daniel and Priya permissions, sign-in and sessions
- saved notes, photos and contact details, and input validation

There are no automated screen or layout tests.

## AI usage

- [AI log](logs/AI_LOG.md)
- Exported AI interaction history: TODO

## Known limitations

- SQLite works on one server only. There is no hosted-database support, and data survives redeploys only with the persistent volume.
- Sign-in uses fixed demo passwords shown on the login screen. There is no sign-up, password reset or rate limiting, so anyone can change the live demo data.
- Demo dates are set when the database is first created, so the seeded deals grow more overdue over time.
- Speech-to-text depends on the browser. It works best in Chrome and Edge and may need an internet connection.
- Note photos are compressed JPEGs stored inside the database, which would not scale.

**Deferred, not built:** deleting photos after a deal closes, per-agent or per-deal stale limits, follow-up drafting, email and text sync, investor groups and a mobile app.
