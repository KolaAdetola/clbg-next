# Sign-up, apply tracking and follow-up: design

Collective Labs Opportunities, 28 December 2026. Status: approved.
Builds on the applicant tracking work (accounts, help requests, Applicants page). It replaces one rule in the 24 December design: **Apply no longer works without an account.**

## Why
Collective Labs wants to know its startups and developers, show them what fits, see who goes to apply, and follow up to offer help.

## Approaches considered
| When people must sign up | Trade-off | Decision |
|---|---|---|
| At "Apply now" | Browsing and shared links stay open | **Chosen** |
| Before seeing anything | More accounts, more people leave | No |

## Sign-up
- Browsing needs no account.
- Apply now, signed out: sign up or sign in, answer the question below, return to the same listing.
- Right after sign-up: "Are you a startup or a developer?" One choice, can be changed in the account. Existing accounts are asked at their next visit.
- The sign-up consent says that apply clicks are recorded and Collective Labs may contact them. Existing accounts agree to this once.

## Suggestions
- Each opportunity gets "For: Startups, Developers or Both", set in the opportunity form and import. Existing ones default to Both.
- Signed-in people see "Picked for you" first. Everything else stays visible.

## Apply tracking
- Apply now goes through the app: it records who, which opportunity and when, then opens the organiser's page. One record per person per opportunity.
- **WhatsApp messages, fliers and QR codes must link to the listing page.** Today the WhatsApp message links straight to the outside form, so those applicants would be missed.
- The outside link is not shown to signed-out visitors.
- A click means they opened the application, not that they submitted it.

## Follow-up and notifications
- 3 days after a click, ask in the app: "How did it go?" Submitted, Stuck (I need help), or Didn't apply.
- Stuck asks what help they need and creates a help request.
- A notifications bell shows: the follow-up, new opportunities for their type, and a deadline within 2 days for something clicked and not submitted.
- The bell keeps a history. Phone notifications are covered below.

## Home screen app and phone notifications
- The site can be added to the home screen with its own icon, and opens full screen (web app manifest and service worker). No app store.
- Publishing a new opportunity sends a push notification to people it is for. It is sent once, not on later edits. Importing many at once sends one combined message.
- A daily job sends the "How did it go?" and 2-day deadline notifications.
- Permission is asked only when someone taps "Turn on notifications", after sign-up. They can turn it off in their account.
- iPhone: works only after adding to the home screen (iOS 16.4 or later), so show short instructions. Android and desktop browsers can allow it directly.
- Settle the web address before inviting people to install. Installs and notification permissions belong to one address and do not move to a new one.

## Admin
- The Applicants page lists everyone who clicked Apply or asked for help, in one list.
- Columns include startup or developer, opportunity, clicked date and answer (No answer, Submitted, Stuck, Didn't apply).
- Filters for type and answer. Stuck people stand out.
- WhatsApp button with a ready "How did your application go?" message.
- Counts per opportunity: clicked, submitted, stuck.

## Later, once Collective Labs owns a domain
Follow-up and reminder emails, and password reset by email. File uploads also remain for later.

## Unchanged
Email and password sign-in, admin roles, Get help, manual add, demo mode (no database means no accounts, and Apply goes straight out).

## Build order
1. Sign-up question, suggestions, apply tracking, follow-up, admin list.
2. Home screen app and phone notifications.

## Left to the builder
Table layout, page styling (subtle, mostly white), wording of messages.
