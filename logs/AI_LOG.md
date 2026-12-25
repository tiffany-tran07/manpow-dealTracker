# AI Log

## Tools I used

- **Freebuff** (AI coding agent): building and editing the Porchlight UI, running tests and builds, updating docs.
- **Claude Code** (Claude Sonnet 5.6): UI redesigns, list sorting, manager chart and overdue alert, tests, deployment setup, README and log drafts.

## Three prompts that mattered

1. **"For every search thing in the application, you should also be able to sort."** Goal: make long lists usable. Kept: one shared sort module used on all three searches.
2. **"Analyze design of agent today screen, we want to apply that to the manager agents screen."** Goal: consistency between roles. The full copy of the layout was too much, so I had it rolled back and kept only the component styling.
3. **Pasting the track brief back in near the end.** Goal: check the product against the requirements. This exposed that Priya couldn't see value by stage and that the README claimed database support that didn't exist.

## Where the AI was wrong

- The README said setting `DATABASE_URL` would move storage to Postgres. No code read it. Caught by searching the code before deploying; removed.
- A scripted style edit cut off everything after one comment, leaving the manager chart unstyled. All tests passed. Caught by viewing the page; restored from a backup.
- Redesigns that sounded good were clunky or generic in use (a "street" of houses for agents, blue and plum stage colors). I rejected them and asked for a revert or the project's palette.

## How I verified the work

- `npm test` (41 tests): stage moves, required reasons, revival, stale boundaries, hold, Today ranking, waiting deals, the more-than-10-overdue alert, value totals, agent and Priya permissions, and saved notes and contacts.
- Gaps: no automated layout tests.
- A production build started on an empty database, seeded it and accepted a sign-in.
- Screens were checked by eye, with desktop and phone-width screenshots for the larger redesigns.

## What I did without AI

- **Product direction and scope:** Moved the work from building immediately to writing a build plan for another agent. Set the goal of eventual deployment, an app version, and the MVP checklist. Directed the product to fit Daniel's existing workflow instead of changing it. Asked for a short Codex handoff containing decisions and mistakes. Approved the stack and first-release scope.
- **Notes and capture:** Proposed photos, written notes, voice-to-text, and recording in-person visits as possible capture methods. Required date and time stamps on notes. Decided not to retain photos on closed deals and approved a 30-day deletion delay.
- **Stages and deal history:** Approved the stages and core flow. Requested a stage chart with a reason dropdown and custom reasons for backward moves. Raised the cases of sudden house damage, a better homeowner offer, and an investor backing out. Questioned whether “Fell through” and “Looking for investor” belonged as stages and whether fallen-through houses should remain in the database. Added the On hold feature after it was suggested.
- **Attention and follow-ups:** Proposed a baseline stale limit that could eventually be adjusted per agent and deal. Approved the stale limits, Today ordering, definition of “stuck,” and next-step rule.
- **Managers and accounts:** Proposed multiple demo accounts, including a second agent, Ida. Requested an alert when an agent has more than 10 overdue items. Proposed manager suggestions, notes, and messages to agents. Approved the value calculation and Priya's read-only dashboard.
- **Investors, properties, and contacts:** Proposed investor and property sections, with deals grouped by investor. Suggested rent potential as a selling point for investors. Raised the need for a contact database for homeowners and investors.
- **Communication and AI:** Proposed AI answers about deal history and editable follow-up email drafts. Suggested Gemini as the likely AI API. Raised email and message connections, then chose copy and paste for now.
- **Oversight of the process:** Had two related decisions combined into one. Clarified that the photo idea did not need detailed specifications yet. Required open issues, decisions, and Claude's mistakes to be tracked.

Some of these ideas were deferred; see the decision log for what shipped.

**What I would not trust AI to do on a team:** TODO, in your own words.

- **Testing the intuitiveness of an application:**

## Full history

TODO: add export links or transcript files for Freebuff, Claude Code and any other tool used.
