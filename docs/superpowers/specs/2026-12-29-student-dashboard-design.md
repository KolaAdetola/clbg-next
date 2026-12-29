# Student dashboard

Status: waiting for approval. Builds on [2026-12-28-signup-apply-tracking-design.md](2026-12-28-signup-apply-tracking-design.md), which stays in force except where this note says otherwise.

## Why

Execs have a dashboard. Signed-in students do not: they stay on the public site, with My applications and their account details on one long page and notifications on another. The aim is one place to come back to, so students meet deadlines and tell Collective Labs how it went.

In the owner's words: "when visitors come in they see the one on the landing page and signed in users have their own opportunities page where they can see and track the opportunities."

## Who sees what

| | Visitors | Signed-in students |
|---|---|---|
| Landing page `/` | As today | As today, with "My dashboard" in the top bar |
| `/opportunities` | The public board, as today | Sent to their own Opportunities page, keeping any search or category |
| `/o/[id]` (WhatsApp links, fliers, QR codes) | As today | Same address, shown inside their dashboard |
| `/account` and the pages under it | Asked to sign in, then brought back to that page | The dashboard |

## The dashboard

The same frame execs have: a sidebar that folds to icons, a white top bar, and tabs along the bottom on phones.

- **Navigation:** Home, Opportunities, Account. The bell, search and a profile menu are in the top bar. Phones have no room for the menu, so there Account has the public site link and sign out.
- **Search** finds open listings only. It never shows drafts, and nothing from the exec side appears.
- **No public top bar, WhatsApp strip or footer** inside the dashboard. The "Are you a startup or a developer?" strip still shows until it is answered.

### Home (`/account`, where sign-in leads)
1. **The next deadline:** the soonest open listing they opened or asked for help with and have not finished, with days left and a button to open the application. If there is none, their next pick. If there is no pick either, a line saying so and a Browse button.
2. **How did it go?** Applications opened three or more days ago with no answer yet, answered in place. This is the bell's rule.
3. **Picked for you:** up to three open listings they have not opened yet.

Empty sections are left out.

### Opportunities (`/account/opportunities`): see and track in one page
Two views, switched at the top of the page:
- **Browse:** the full board, with the same categories, search and filters as the public one. A listing they are tracking also shows where they are with it: Opened, Sent to Collective Labs, Collective Labs is helping, Submitted, Won, Not selected or Didn't apply.
- **My applications:** today's list: everything they opened or asked for help with, its status, "How did it go?" and the button to open it again.

Tracking starts when they tap Apply now or ask for help, as it does today.

### Account (`/account/settings`)
Name, email, WhatsApp, startup or developer, sign out and delete my account, as today.

### Notifications (`/account/notifications`)
As today, inside the dashboard, opened from the bell.

### A listing on a phone
The Apply bar takes the place of the tabs while the listing is open, so there is never a double bar. Closed listings show the tabs.

## Rules
- Reuse the tokens and classes in `tailwind.config.ts` and `globals.css`. Mostly white panels on the light grey page, hairline borders, crimson as the accent. No new fonts, colours, gradients or libraries.
- 390px and desktop, no sideways scroll, 44px touch targets.
- No database changes. No new data is collected.
- Sign-in, sign-up, the startup or developer question, set password and "account deleted" pages stay outside the dashboard.
- Demo mode has no student accounts, so it has no student dashboard.
- Test database only. Local commits, no push.

## Not included
- Saving a listing for later without tapping Apply. It would need a new table.
- The home screen app and push notifications (step 2 of the earlier design).

## Approaches
1. **Their own page inside the dashboard, one shared frame (chosen by the owner).** The exec frame takes a few settings, and both sides use it. Visitors' pages do not change. The cost is checking listings in two frames.
2. **Send students to the public board from the dashboard.** Less work, but the sidebar disappears whenever they browse, and there is nowhere to show tracking.
3. **A separate student frame copied from the exec one.** The two would drift apart.

## My calls, for the owner to check
- My applications is a view inside Opportunities, not its own sidebar item, because the owner described seeing and tracking as one page.
- "Closed" listings stay behind the existing "Show closed" filter.
- The footer's "Sign in" link says "My dashboard" for signed-in students.
