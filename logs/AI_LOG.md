# AI Log

## Tools I used

I used the free version of Claude during the initial planning stages. I worked through product details such as attaching camera photos to notes, speech-to-text, toggleable stale dates, early UI designs and stack choices.

I used Codex to carry out Claude’s initial design plans and to copy design elements from a UI I referenced. I switched between Codex models depending on the task: Luna for quick answers, Sol for building, and Astra for replicating UI design.

When I had a new UI idea, I returned to Claude and described what I wanted. Claude helped structure my idea into a prompt, which I relayed to Codex. Codex built the change, and I directly told Codex what needed to be corrected after reviewing it.

I used T3 Code to continue working with Claude Code, and Freebuff for additional UI testing and feedback. During periods when Codex and Claude Code were unavailable, I used Freebuff to continue manual UI testing and review the application’s general feel and flow.

## Three prompts that mattered

1. **“Replace Today with an Overview: up to 5 priority actions.”**
   I was trying to make Daniel’s first screen immediately useful. The result became the daily checklist, Next up section and upcoming dates.

2. **“Redesign the deal drawer so the controls are next to what they affect instead of all grouped under actions.”**
   I was trying to make the workflow easier to understand. The result separated stage controls, next move, deal status and editable details.

3. **“Make flow charts showing the stages with notes underneath the nodes for each deal.”**
   I was trying to make deal progression understandable at a glance. The result was a visual stage journey with notes beneath each stage.

## Where the AI was wrong

- The app initially claimed that `DATABASE_URL` would switch storage to Postgres, but no code supported it. I found this by searching the repository and removed the claim.
- Priya’s role selector changed, but the visible manager view did not. I caught this by switching accounts manually and corrected the renderer.
- The first waiting design added a check-back date, and the first stage arrows committed immediately. I reviewed the interaction and changed both designs.
- The first mobile layout was too long, the queue and contact lists needed contained scrolling, and “No next step” had poor contrast. I caught these through visual review and requested fixes.
- Closing was initially styled as red, implying that it was a bad outcome even though it represents a successful outcome. I corrected that distinction.

## How I verified the work

- I ran the current automated suite, and all 41 tests passed.
- I tested stage moves, backward reasons, fall-through, revival, stale limits, holds, waiting, Today ordering, value totals, permissions, contacts and notes.
- I built the production app and checked that it started with an empty database, seeded data and accepted sign-in.
- I switched manually between Daniel, Ida and Priya.
- I checked desktop and 375px mobile layouts, contrast, clipping, navbar behavior, the fullscreen deal view and scrollable notes.
- I ran `git diff --check`.

## What I did without AI

I decided to fit the product to Daniel’s workflow, specified the daily checklist, chose the visual stage journey, defined the stage rules and decided what to defer.

I also manually reviewed the product, identified confusing screens, tested the role switch, requested the mobile behavior and decided how the deal drawer and history should work.

I would not trust AI to decide whether an application is intuitive. It can implement a flow and pass tests, but a person still needs to use the product and judge whether the screen is understandable and actionable.

## Full history

- [Claude project conversation](https://claude.ai/share/01372f42-b1cf-41fd-a89b-11a6fd9578ca)
- [Claude Code transcript](../transcripts/claude-code-transcript.md)
- [Codex chat 1 transcript](../transcripts/codex_transcript_chat1.md)
- [Codex chat 2 transcript](../transcripts/codex_transcript_chat2.md)
- [Codex chat 3 transcript](../transcripts/codex_transcript_chat3.md)
- [Codex chat 4 transcript](../transcripts/codex_transcript_chat4.md)
- [Freebuff transcript](../transcripts/freebuff_transcript.md)

The repository does not contain a separate general Claude transcript file; the Claude share link above is the available record for that work.
