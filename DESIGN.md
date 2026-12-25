# Porchlight design spec

Direction: **night-shift deal desk**. Calm, dense enough to scan, dark, no shadows. Applies to the Next.js app and the static landing fallback. Keep existing capabilities and data model.

## Fix first (verify in code)

- Use the user's local date for labels and overdue logic. The Today intro greeting matches the local time of day.
- Right edge clips (New lead, 4th metric card, search).
- Queue order: closing today or passed, overdue (oldest first), due today, closing within 7 days, missing next step, stale. Each deal uses its highest priority. Sort before limiting visible rows. Show every reason that put a deal there.
- "Needs attention" count and caption must match the queue, including missing next steps.

## Workflow (settled)

- Stages stay as they are: New lead, Evaluating, Offer made, Negotiating, Under contract. Closed and Fell through are end states, shown below the board.
- **The drawer is the only place to move a deal.** Use a "Move stage" control in the drawer, not drag-and-drop. The board does not move deals.
- One screen for each job:
  - **Today** is the agent's priority list. The separate Deals list view is removed.
  - **Pipeline** is the agent's full board of live deals. Search lives here.
  - **Manager** is Priya's home.
  - **Contacts is folded** into the deal drawer. There is no Contacts nav item.
- Every live deal has: stage, one next step with a date, last homeowner contact date, optional hold with a return date, closing date, and history.
- **Contact info** (phone or email) is optional at deal creation. A red dot marks a deal where the homeowner or investor has no phone and no email. If a new lead has no contact info, the deal drawer opens to prompt for it.
- **Today layout:** checklist in the left column under a small "Good day" greeting; **Next up** above **Coming up** in the right column, top aligned. Mobile stacks in that order: checklist, Next up, Coming up.
- **Today first-visit briefing:** shows once per local day per account as a static centered card. It shows **Today**, the local date and a time-appropriate greeting (morning, afternoon or evening), then a short summary like "6 must do today · 2 closing within 7 days", then up to three top tasks as rows using the list row styles. The top tasks are the tasks that must be done today (closing today or passed, overdue, due today) plus high-priority tasks closing within 7 days; it falls back to all ready tasks when none match. There is no auto-advance, no carousel, no drag and no instruction line. One click on a task opens its deal in the drawer above the briefing; closing the drawer returns to the briefing. Clicking anywhere outside a task animates the briefing card from the center into the normal Today checklist while the overlay fades away. The docked Today page stays visible behind the briefing through a light transparent overlay. The layout does not move or reorder for the briefing. Controls: a single **Esc** button (and the Escape key) closes it. There is no Replay intro button. Reduced motion skips straight to the docked view. Viewing, closing or clicking a deal never completes or changes a task. Later visits the same day open the docked view.
- **Today's Next actions** card has **Ready** and **Waiting** tabs with counts. Each row is one card: one short action that includes the homeowner's name, plus one label (2d late, Today, Closes Mon, Closes today, Closing passed, No date, Stale). The whole row opens the deal. Rows have a subtle left-to-right gradient: warm red for closing today or passed and overdue, amber for due today or closing soon, neutral for the rest. It shows four rows, then **View all** opens the full list in a drawer. Sort before limiting: closing today or passed, overdue (oldest first), due today, closing within 7 days, missing next step, stale. Each deal uses its highest priority. Waiting deals sit in the Waiting tab and pause stale and overdue flags; a waiting deal with a check-back date returns to Ready on that date.
- **Next up** uses the first item of the same sorted checklist and shows the task line without repeating the homeowner's name.
- **Coming up** is a month calendar with previous and next month buttons. Each day shows a dot for a closing and a dot for a next step. Pick a day to list its items below the grid, closings first with a "Closing" label. **Later closings** opens Deals filtered to later closing dates (including Jan 8).
- Today has no "Needs attention" section and no "Review priority" link. Deals keeps urgency as small labels and the optional Needs attention filter, plus a **Closed** filter chip.
- Drawer actions also include **Waiting on them** with a check-back date and **Response received** to clear it.
- The note box lives in the deal panel above Next step and scrolls with the drawer; it does not stick to the viewport. Each note saves date, time, author and stage visit. History is collapsible with **All history** / **Notes only**, grouped by stage visit (newest first, only the current block open by default), with a stage filter that keeps visits separate. Visits come from existing stage-change notes; old history is not rewritten.
- Drawer actions (agent, owner only; Priya is read-only):
  - **Log contact**: add a note and set last homeowner contact to today. This resets the stale clock.
  - **Move stage**: needs a dated next step. A backward move or a move to Fell through needs a reason. A move to Closed records the closing date.
  - **Set next step**: action and date.
  - **Put on hold / remove hold**: return date and reason. Hold pauses stale warnings; closing flags stay visible.
  - **Close**: Closed or Fell through. Fell through needs a reason.
- **Proposal (not confirmed):** Business rules live in `logic.js` only. The page imports them; do not copy them into the page.

## Tokens (`:root`)

| Token                      | Value                             |
| -------------------------- | --------------------------------- |
| page / sidebar             | `#0E0F11` / `#121316`             |
| panel / hover / drawer     | `#181A1E` / `#202329` / `#1C1F24` |
| border / input border      | `#2C3037` / `#5F6672`             |
| text / secondary           | `#F5F6F7` / `#A9AFB8`             |
| accent (dark text on it)   | `#EFBD70`                         |
| warning / danger / success | `#E5B171` / `#F29B9B` / `#8FCBA8` |

- Type: Host Grotesk for headings (28px page, 18px section); Instrument Sans body 14px, 12px minimum, tabular numbers.
- Spacing: 4, 8, 12, 16, 24, 32. Radius 8px.
- Amber only for primary actions, selection and focus. Status colors only for status, always with a text label.
- Hover lightens the surface; 2px focus ring; selected gets a soft blue tint. Check contrast.

## Screens

- **Shell:** tinted active nav item without a permanent ring. Merge top bar and page header on desktop. Use a recognizable bell. Keep the demo role switch so a reviewer can see all three roles.
- **Nav (agent):** Today, Deals, Properties. There is no Contacts item.
- **Nav (Priya):** Manager is her home and first nav item. Today is not shown to her. Pipeline and Properties stay read-only for her.
- **Today:** compact header (date, New lead). Left column: greeting and Next actions checklist cards. Right column: short Next up hero above the Coming up month calendar (day dots for closings and next steps, items for the picked day below the grid). Mobile stacks in that order. No agent column on an agent's own view. No List/Pipeline toggle.
- **Deals:** one bar on top with short tabs **By stage** (first, the default) / **All deals**. Filters and search apply to **All deals** only (name, address, investor search; status chips All, Needs attention, Waiting; stage filter; date filter on next step, closing, created, or last contact date with From/To). **By stage** always shows every deal and hides the filter controls. The word "Pipeline" is not used. **By stage:** count leads, value is small below it; cards show name, next step, small value and flags; opens the drawer. Closed and Fell through totals stay below the board. **All deals:** count-first summary, flat rows. **Manager:** deal count and money have equal weight on all manager screens; title is "Deals overview". Closed and Fell through summarized below. Search here; search matches homeowner names and investor names.
- **Properties:** kept as a top-level nav item for now.
- **Drawer:** read first: status, next step, then the People block, then the workflow actions, then history. Next step and stage stay visible without scrolling. Edit controls open on request. A stage move shows only allowed target stages from the stage rules. Reason field appears only when the rules require it.
- **People block (in drawer):** homeowner name and investor name, or "Looking for investor" when empty. When the investor is on other deals, show "also on N other deals". Homeowner and investor are not shown on Today or Pipeline rows.
- **Manager (Priya):** stuck deals and agent overdue counts first, then value by stage. Alerts open the affected deals. Read-only; no edit controls.
- **Landing:** same tokens; product preview is a real current capture; make the three metrics specific or remove them; no unverified pricing or trust claims.

## Wireframes

```
LANDING
porchlight   Product Process Pricing FAQ     Log in [Open demo]
Keep every deal moving.          [ Today preview:          ]
Supporting copy                  [ closing, overdue, stale ]
[Open demo]  See the process

TODAY (agent)
Sidebar | Today · date                 [Search] [+ New lead]
        | need attention | closing | overdue | no next step
        | Group heading
        | Name/address   Next step, date   Stage   $   Flag

PIPELINE (agent)
Pipeline                        [Search] [Needs attention]
New | Evaluating | Offer made | Negotiating | Under contract
Closed (count, $)                  Fell through (count, $)

DRAWER (agent, owner)
Homeowner name [Status]
People: homeowner · investor (also on N other deals)
Next step  [action] [date]  [Save]
[Log contact] [Move stage] [Hold] [Close]
History

MANAGER (Priya)
Manager · Pipeline overview
Agents: Daniel (live, stuck, overdue)  |  Stuck deals [Open]
Value by stage
```

## Small screens

Below about 900px collapse the sidebar; stack rows; full-screen drawer with actions above history; Pipeline shows one stage at a time with a selector. No sideways page scroll at 375px.

## CSS cleanup

Move colors to shared `:root` tokens, edit the original component rules, then delete the dark overrides at the end of `styles.css`. Share tokens and components across both pages. Go one component at a time and compare screenshots.

## Order of work

1. Fix-first list. 2. Tokens and CSS cleanup. 3. Today (remove the Deals list; field-view removal only if the proposal is approved). 4. Drawer: People block, workflow actions, mobile. 5. Pipeline (search by investor), Manager home, landing.

**Proposals (not confirmed):** remove the field-view graphic and metric cards on Today; move all deal rules into `logic.js` and import them in the page.

**Later:** density option, remembered filters, drag-and-drop stage moves. **Avoid:** gradients, glows, glass, new charts, light theme, decorative animation, and forcing Kokonut/Bklit components where plain UI is clearer.
