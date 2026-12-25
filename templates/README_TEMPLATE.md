# Agent Deal Pipeline

One sentence: a deal pipeline for real estate agents that prevents missed follow-ups and gives managers a clear view of every live deal.

**Live URL:** https://manpow-dealtracker-production.up.railway.app/
**Track:** [Track 2: Agent Deal Pipeline](https://github.com/manpow/intern-build-challenge/blob/main/tracks/02-agent-pipeline.md)
**Video walkthrough:** 

## The problem

Daniel manages about 30 homeowner deals across spreadsheets, text messages, and sticky notes, so follow-ups slip and his manager Priya cannot see status without asking. The product should let Daniel know what needs attention today and let Priya understand the pipeline and deal history without a status meeting.

## What I built

The core flow, step by step. What a first-time user should click. Make sure this explains the required end-to-end flow:

1. Enter as Daniel and open an overdue deal.
2. Add a timestamped homeowner-contact note.
3. Set the next step and its date.
4. Move the deal forward, including any required next step.
5. Refresh the page and enter as Priya to see the persisted update and history.

Also describe the Today view, stage view, search, new-lead flow, contact handling, and how deals needing attention are shown.

Document the stage model: New lead, Evaluating, Offer made, Negotiating, Under contract, Closed, and Fell through. Include the allowed forward, backward, revival, and fall-through moves and how reasons are recorded.

## Key decisions

Link to your decision log. Summarize the top three here.

At minimum, cover the stale thresholds by stage (2, 5, 3, 3, and 7 days), the definition of stuck, the value rule (offer amount or list price), and why on-hold pauses stale warnings but does not hide closing flags.

## Architecture

Stack, database, hosting, and why. A simple diagram or a short list is fine. Note monthly hosting cost at this scale. Explain how database permissions enforce that agents can edit only their own deals and contacts while Priya can view everything but cannot edit.

Mention that the stage, stale, hold, ranking, totals, and permission rules live in pure functions or otherwise reusable logic where applicable.

## Running locally

Exact commands, from clone to running app. Include required environment variables by name, never by value.

## Tests

How to run them, and what they cover. Include tests for stage transitions and reasons, stale-day boundaries, on-hold behavior, Today ranking, value totals, the more-than-10-overdue alert, and Daniel/Priya permissions.

## AI usage

Link to your AI log and your exported AI interaction history.

## Known limitations

What is unfinished, fragile, or wrong. Honesty here scores better than surprises later.

Call out intentionally deferred work such as photo retention, per-agent or per-deal stale limits, follow-up drafting, message sync, voice input, investor groups, property browsing, and a mobile app. Do not describe these as shipped unless they are actually implemented.
