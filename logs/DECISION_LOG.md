# Decision Log

## The user and the problem

Daniel is an agent juggling about 30 homeowner deals across a spreadsheet, texts and sticky notes, so follow-ups slip. His manager Priya can't see where anything stands without asking. Success: Daniel knows his day in 30 seconds, and Priya stops asking for status updates.

## Five decisions

1. **Fit Daniel's workflow** (product). _Options:_ reshape how he works, or fit around it. _Why:_ a tool he has to adapt to is one he stops updating. The first release is deliberately small.
2. **A short pipeline with explicit exceptions** (product). _Options:_ a stage for every situation, or five live stages plus back moves, fall-through, revival and On hold. _Why:_ damage, better offers and investor withdrawals need history, not more columns.
3. **Rules in one file, enforced on the server** (technical). _Options:_ rules in each screen, or one shared `lib/logic.js` used by the UI, API and seed. _Why:_ the screen and the server cannot disagree, and the rules are testable.
4. **SQLite** (technical). _Options:_ a hosted Postgres database, or SQLite through Node's built-in `node:sqlite`. _Why:_ real persistence with no extra service, which is enough for three demo users.
5. **Railway with a persistent disk** (hosting). _Options:_ Vercel plus a hosted database, or Railway. _Why:_ Vercel has no persistent disk, so SQLite would have meant changing the database layer. Railway needed no code changes.

## The questions for this track

- **Stages and moves:** New lead → Evaluating → Offer made → Negotiating → Under contract → Closed. Offer made can skip to Under contract when the seller accepts. Back moves and fall-through need a reason. A fallen-through deal can be revived to New lead. Closed is final.
- **Homeowner contact:** only logging contact with the homeowner resets the stale clock, because a note to yourself doesn't move the seller.
- **Stale limits (days):** New lead 2, Evaluating 5, Offer made 3, Negotiating 3, Under contract 7. New leads cool fastest and open offers can't sit; evaluation and contract work take longer. These are starting values.
- **Next step:** a stage move needs a dated next step, because a note alone doesn't say what happens next or when.
- **On hold:** pauses stale warnings until the return date. Closing flags stay, since a closing date doesn't move because a deal is paused.
- **Priya:** read-only, enforced by the server on every request (not by database rules). She sees each agent by name, not only totals, so she knows whom to help.
- **Value:** the offer amount if there is one, otherwise list price. Closed and Fell through are totaled separately.

## Assumptions

- Investors are usually identified before an offer, and Daniel presents offers for them. An investor is optional.
- `properties.json` listing status is not the deal stage.
- Stale limits suit all agents. If not, they would need to be configurable per agent or deal.
- One small team. More teams would need team-scoped permissions and another database.

## What I cut

Configurable stale limits, AI follow-up drafts and deal-history questions, email and text sync, manager messages to agents, investor grouping and rent potential, scheduled photo deletion, and a native app. None is needed to stop a follow-up slipping, and copy and paste covers communication for now.

## What broke

- The README said setting `DATABASE_URL` would switch to Postgres. The code never supported it. Found while checking the brief; removed.
- A style edit deleted the manager chart's styling while tests still passed. Found by looking at the page; restored.
- A "Where deals stall" chart was planned on stage history, but seeded deals have almost none. It measures time in the current stage instead.

- A deal on hold or waiting on a reply dropped off Today even with a closing the next day, against my own rule. Found by trying edge cases; fixed and tested.

## Hosting and cost

Railway, one instance, SQLite on a mounted volume. About $0 on the Free plan or $5 a month on Hobby. With 1,000 users tomorrow, the single SQLite server breaks first: database calls block the one Node process, photos stored in the database would fill the disk, and there is no rate limiting.

## With one more week

1. Real accounts and rate limiting, because the public demo logins let anyone change the data.
2. Hosted Postgres and photo file storage, because the single disk limits growth.
3. Editable AI follow-up drafts, which save Daniel time once the data is safe.
