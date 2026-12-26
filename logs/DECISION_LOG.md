# Decision Log

## The user and the problem, in my own words

Daniel is a real-estate agent managing about 30 homeowner deals for investors. He uses spreadsheets, texts and sticky notes, so follow-ups slip and his manager, Priya, struggles to understand and keep track of his progress. Success means Daniel can quickly see what needs attention, understand a deal’s history, and complete the day’s most important work. It would also mean that Priya can understand the progress of any one of Daniel's deals without needing to consult him. Priya should also be able to quickly understand Daniel's current workload and where he is following behind.

## Five decisions I made

1. **Decision:** Daily checklist that pops up upon first opening the application.
   **Options:** Let agents enter the workspace immediately, or require them to review the most important deals on the checklist first.
   **Why:** Agents should recognize urgent work before browsing or editing the rest of the app. It also gives agents the information they need to plan their schedule for today based on deadlines.

2. **Decision:** Make deal progression easy to understand at a glance with a stage-flow chart and notes beneath each stage.
   **Options:** Show a deal's history as a text list or display the progression visually.
   **Why:** Having a chart within each deal makes it easier to understand what happened at each stage and how the deal progressed. Tethering notes beneath each stage allows others to quickly understand the context of the progression, aiding in any further decision making.

3. **Decision:** Add homeowner contact information to deals.
   **Options:** Allow agents to keep track of customer contact information on there own, or store all contact information within a homeowner profile.
   **Why:** Adding contact information to the application means there's one less thing agents manually need to keep track of. It also gives managers the flexibility of personally contacting homeowners if something is amiss with their current agent. Additionally, if this application is to be synced with emails/text messages in the future, the contact information is already there to use.

4. **Decision:** Use Next.js and React for the frontend, Next.js API routes for the backend, and SQLite for the database.
   **Options:** Use separate services with hosted Postgres, or keep the application and rules together with SQLite.
   **Why:** This provides interactive screens, server-enforced workflow rules and real persistence without adding unnecessary services for a small demo.

5. **Decision:** Host the app on Railway with a persistent SQLite volume.
   **Options:** Use Vercel with Supabase/Postgres, or use Railway with the existing SQLite implementation.
   **Why:** Railway supports the current database without a rewrite, and the persistent volume keeps data across redeploys.

## Assumptions

- Investors are usually identified before an offer.
- Daniel presents offers on investors’ behalf.
- Stale limits are starting values and may eventually need to vary by agent or deal.
- An investor is optional.
- The data is synthetic.
- The app is for one small team.

If these assumptions are wrong, the product would need configurable rules, stronger team permissions, different investor workflows or a more scalable database.

## What I cut

I did not build AI message generation, email/text synchronization, configurable stale limits, scheduled photo deletion, investor grouping, rent analysis, a native mobile app or full AI deal questions.

Cutting these was the right call for 24 hours because the core problem was missed follow-ups, not communication automation or advanced reporting.

## What broke

- Priya’s role switch initially changed the selector but not the visible manager view. The renderer was corrected.
- The first mobile layout was too long, and queues and contact lists needed contained scrolling. In fact, many layout changes were adapted specifically for mobile to make it intuitive for mobile users.
- Many repeated design elements throughout the pages, making the app pages hard to distinguish. I searched for relevant UI's to reference before applying and adapting them to the application.
- Stage arrows initially committed immediately. This meant if I moved up a stage on accident and moved back a stage, a reason would be required. The interaction was changed to Change → Select → commit so that users could confirm their stage without every misclick being logged.
- The app also had an incorrect date, placeholder text, an unstyled checklist and a layout gap. These were corrected.
- A held or waiting deal with a near closing disappeared from Today. The rule was fixed and tested.

I verified the current implementation with 41 passing tests, production builds, desktop and mobile screenshots, and manual checks using Daniel, Ida and Priya.

## Hosting and cost

The current app is hosted on Railway and uses SQLite on a persistent volume. The estimated cost is about $0 on the Free plan or $5 per month on Hobby at this scale.

If 1,000 people used it tomorrow, the single SQLite server would be the first limitation. Database work would compete inside one Node process, photo data would fill the disk, and the app would need stronger authentication, rate limiting and a hosted database.

## If I had one more week

1. Add more accounts to see how the application reacts to scale.
2. Stronger authentication and rate limiting because the public demo accounts are not safe for real users.
3. Generate follow-up messages with LLM using context of the deal and contact information of customer.
4. Add image-to-text for note photos so agents can extract written details from a property image instead of typing them manually.
5. Have configurable stale deal time limits for each stage of a deal because each deal runs on a different timeline.
6. Have next steps be a checklist of all the steps needed to progress to the next stage, each item with its own deadline. When all items are completed, agent knows to move to the next stage.
7. Schedule photo deletion so the application isn't overloaded with unused data.
8. Add an AI chatbot which managers can use to retrieve specific information about a deal, agents, and other details.
9. Add configurable notifications for managers so they can create their own alerts based on different situations (high urgency alert, low urgency alert, etc.), along with some additional presets.
10. Allow managers to reassign deals to other agents (help redistribute workload) and edit deals when they deem necessary.
11. Test the workflow with real agents, especially the daily checklist, note pictures, image-to-text, stage chart and distinction between next move and deal status.
12. Move to hosted Postgres and external photo storage so the app can scale beyond one Railway instance.
