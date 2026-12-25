# AI Log

One page. Plain words.

## Tools I used

List every AI tool, model, or harness. Note what each one was for.

- **Freebuff** (AI coding agent) for building and editing the Porchlight UI, running tests and builds, and updating the docs.

Example: "Claude Code for building, ChatGPT for researching cap rate formulas, v0 for a first UI draft I mostly threw away."

## Three prompts that mattered

Paste or summarize the three prompts that most shaped the product. For each one, say what you were trying to do and what you did with the output.

1.
2.
3.

## Where the AI was wrong

At least one concrete example. Wrong formula, broken code, bad assumption, invented API, insecure pattern. What did it produce, how did you catch it, and what did you change?

## How I verified the work

How do you know the core logic is right? Tests you wrote, numbers you checked by hand, edge cases you tried, code you read line by line. Be specific. For this track, include stage transitions and required reasons, stale boundaries, on-hold dates, Today ranking, value totals, the Priya overdue-alert threshold, persistence after refresh/redeploy, and database permissions.

## What I did without AI

Which parts did you design, decide, or write yourself? What would you not trust AI to do on a team, based on this experience?

### Product direction and scope

- Moved the work from building immediately to writing a build plan for another agent.
- Set the goal of eventual deployment, an app version, and the MVP checklist.
- Directed the product to fit Daniel's existing workflow instead of changing it.
- Asked for a short Codex handoff containing decisions and mistakes.
- Approved the stack and first-release scope.

### Notes and capture

- Proposed photos, written notes, voice-to-text, and recording in-person visits as possible capture methods.
- Required date and time stamps on notes.
- Decided not to retain photos on closed deals and approved a 30-day deletion delay.

### Stages and deal history

- Approved the stages and core flow.
- Requested a stage chart with a reason dropdown and custom reasons for backward moves.
- Raised the cases of sudden house damage, a better homeowner offer, and an investor backing out.
- Questioned whether “Fell through” and “Looking for investor” belonged as stages and whether fallen-through houses should remain in the database.
- Added the On hold feature after it was suggested.

### Attention and follow-ups

- Proposed a baseline stale limit that could eventually be adjusted per agent and deal.
- Approved the stale limits, Today ordering, definition of “stuck,” and next-step rule.

### Managers and accounts

- Proposed multiple demo accounts, including a second agent, Ida.
- Requested an alert when an agent has more than 10 overdue items.
- Proposed manager suggestions, notes, and messages to agents.
- Approved the value calculation and Priya's read-only dashboard.

### Investors, properties, and contacts

- Proposed investor and property sections, with deals grouped by investor.
- Suggested rent potential as a selling point for investors.
- Raised the need for a contact database for homeowners and investors.

### Communication and AI

- Proposed AI answers about deal history and editable follow-up email drafts.
- Suggested Gemini as the likely AI API.
- Raised email and message connections, then chose copy and paste for now.

### Oversight of the process

- Had two related decisions combined into one.
- Clarified that the photo idea did not need detailed specifications yet.
- Required open issues, decisions, and Claude's mistakes to be tracked.

This is a partial development record, not a complete list of contributions. More entries will be added as development continues.

## Full history

Link or file path to your exported AI interaction history for every tool above. If a tool cannot export, say so here and include screenshots or a transcript file in the repo.
