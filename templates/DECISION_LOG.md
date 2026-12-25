# Decision Log

Copy this file into your repo and fill it in. One page. Plain words.

The brief left questions unanswered on purpose. This is where you show your thinking.

## The user and the problem, in my own words

Two or three sentences. Who is this for, and what does success look like for them?

## Five decisions I made

For each: the decision, the options you considered, and why you chose this one.

1. **Workflow-first scope** / **Options:** reshape Daniel's process, or fit the product around it. / **Why:** The product should reduce missed follow-ups without forcing Daniel to adopt an unfamiliar workflow. The first release is intentionally bounded, deployable, and documented through a handoff.
2. **Capture and history** / **Options:** support several capture methods immediately, or begin with timestamped written/contact notes and defer detail-heavy photo work. / **Why:** Notes and visit history are the core audit trail. Photos may be useful, but the retention decision is separate: do not keep them on closed deals and delete them after 30 days.
3. **Stage and exception model** / **Options:** make every situation a stage, or keep a small core pipeline with explicit backward moves, reasons, fall-through, revival, and On hold. / **Why:** Damage, better offers, investor withdrawal, and other exceptions need history without turning the pipeline into a list of edge-case stages. “Looking for investor” is better treated as deal context/attention than as a replacement for the core stage model.
4. **Attention and management visibility** / **Options:** rely on manual scanning, or define stale/stuck rules, Today ordering, dated next steps, and an overdue threshold. / **Why:** A baseline stale limit, configurable later per agent/deal, gives Daniel actionable follow-up while the more-than-10-overdue alert and Priya's read-only view give managers useful oversight without edit access.
5. **Investor, contact, and communication scope** / **Options:** build full investor/property browsing and synchronized messaging, or establish investor/property/contact records and use copy/paste communication first. / **Why:** Grouping deals by investor, recording rent potential, and keeping homeowner/investor contacts supports the workflow. Email/message sync, editable follow-up drafts, and AI deal-history answers can follow after the core flow is stable. Gemini is the current likely AI API, not a final integration commitment.

Include at least one product decision, one technical decision, and one hosting decision.

The current planning record covers the product decisions above. The final technical and hosting choices still need to be recorded here once they are confirmed; they are not inferred from the product discussion.

For this track, also address:

- Why these stages and transition rules fit Daniel's workflow, including back moves, fall-through, and revival.
- What counts as homeowner contact and why only homeowner contact resets the stale clock.
- Why the stale thresholds are New lead 2 days, Evaluating 5, Offer made 3, Negotiating 3, and Under contract 7.
- Why every live deal needs a dated next step, while notes alone do not satisfy that requirement.
- Why on hold pauses stale warnings until a date but leaves closing flags visible.
- Why Priya is read-only and how permissions are enforced in the database.
- Why Priya sees an explicit list of agents under her wing, including each agent's live-deal count, stuck deals, overdue next steps, and workload status, instead of only an aggregate dashboard.
- Why value uses offer amount first and list price otherwise, with Closed and Fell through totaled separately.

## Assumptions

What did you assume about the user, the data, or the domain? How would the product change if an assumption is wrong?

Consider the handoff assumptions: investors are usually identified before an offer, Daniel presents offers on investors' behalf, stale limits are starting values, an investor is optional but should be flagged from Offer made onward, and `properties.json` listing status is not the deal stage.

## What I cut

What did you deliberately not build? Why was cutting it the right call for 24 hours?

The handoff explicitly defers photos, configurable stale limits, follow-up drafts, voice input, “Ask about this deal,” investor groups, property browsing and yield, Priya's notes and messages, email/text sync, and a mobile app. Explain which of these you cut and why.

The current scope also keeps communication at copy/paste and treats the photo idea as needing no detailed specification yet. These are deliberate deferrals, not claims that the capabilities are shipped.

## What broke

What failed during building or deployment? How did you find it and fix it? If nothing broke, say what you checked to be sure.

## Hosting and cost

Where is it hosted, what database, what does it cost per month at this scale, and what breaks first if 1,000 people use it tomorrow?

## If I had one more week

The next three things you would build or fix, in order, and why that order.
