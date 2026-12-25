# Submission Checklist

Send all of this in one message or form submission. Check every box first.

- [ ] Name
- [ ] Email
- [ ] Resume or LinkedIn profile URL
- [ ] Track number and name
- [ ] Deployed URL, working when clicked
- [ ] Demo login, if the product needs one
- [ ] Repo URL, public or shared with us
- [ ] Video walkthrough URL, 3 to 5 minutes
- [ ] AI interaction history, export or share link, for every AI tool used
- [ ] AI log in the repo, filled in from `templates/AI_LOG.md`
- [ ] Decision log in the repo, filled in from `templates/DECISION_LOG.md`
- [ ] Start and end time of the 24 hours, with timezone
- [ ] Roughly how many hours actually worked

## Track 2 readiness

- [ ] Daniel, Ida, and Priya demo entry points work; agents can edit only their own deals and contacts, and Priya is read-only
- [ ] The pipeline includes New lead, Evaluating, Offer made, Negotiating, Under contract, Closed, and Fell through
- [ ] Forward moves, back moves, fall-through, revival, required reasons, and signed-deal closing flags behave as documented
- [ ] Every live deal can have a dated next step; missing, overdue, stale, on-hold, and past-closing states are visibly distinct
- [ ] Homeowner-contact notes are stamped with date, time, author, stage, and contact type, and reset stale status only when marked as homeowner contact
- [ ] Daniel's Today view prioritizes closings, overdue items, due-today or missing next steps, then stale deals
- [ ] Priya can see counts and value by stage, stuck-deal reasons, deal history, and the alert for more than 10 overdue next steps by one agent
- [ ] Values use offer amount first and list price otherwise; Closed and Fell through are totaled separately
- [ ] Demo data includes stale, overdue, on-hold, closing-soon, and fallen-through deals, using synthetic contact information
- [ ] Tests cover transitions, stale boundaries, holds, ranking, totals, alert threshold, and permissions

## Video walkthrough guide

3 to 5 minutes. Screen recording with your voice. Cover:

1. The user and the problem, in your own words. 30 seconds.
2. The core flow, live on the deployed URL. Not slides.
3. One decision you are proud of, and one thing you cut.
4. One place the AI was wrong and how you caught it.
5. What you would build next.

We are not scoring video production quality. We are checking that you understand what you built.
