# Porchlight design spec

Direction: **night-shift deal desk**. Calm, dense enough to scan, dark, no shadows. Applies to the Next.js app and the static landing fallback. Keep existing capabilities and data model.

## Fix first (verify in code)

- Today showed Dec 25 on the evening of Dec 24. Use the user's local date for labels and overdue logic; match the greeting to the time or drop it.
- Right edge clips (New lead, 4th metric card, search).
- Queue order: closings, then overdue, then due today or missing next step, then stale. Show every reason that put a deal there.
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
- **Nav (agent):** Today, Pipeline, Properties. There is no separate Deals list view, and there is no Contacts item.
- **Nav (Priya):** Manager is her home and first nav item. Today is not shown to her. Pipeline and Properties stay read-only for her.
- **Today:** compact header (date, search, New lead). One clickable summary strip (needs attention, closing, overdue, no next step) instead of four cards. **Proposal (not confirmed):** remove the field-view graphic and the metric cards. One ranked list only: closings, overdue, due today or missing next step, stale. Flat rows with dividers, left-aligned: name/address, next step and date, stage, value, every flag. No agent column on an agent's own view. No List/Pipeline toggle.
- **Pipeline:** 260px columns with count and value; cards show name, next step, value and flag; horizontal scroll; opens the drawer. Closed and Fell through summarized below. Search here; search matches homeowner names and investor names.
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
