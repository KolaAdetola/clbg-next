# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Two audiences, weighted equally when design trade-offs come up:

- **Startups and developers (public board):** Nile University student founders, teams and developers looking for competitions, grants and programmes they can enter. They often arrive from a flier shared in a Collective Lab WhatsApp group, usually on a phone, wanting to know quickly whether they qualify, what winning is worth and how long they have left.
- **Collective Lab execs (admin):** the Collective Lab team who post and manage opportunities, watch deadlines, make fliers and WhatsApp messages to share them, and follow up with the people who go to apply.

## Product Purpose

Collective Lab Opportunities collects startup opportunities that Collective Lab has checked and gets them in front of Nile University students in time to apply. It has three jobs:

1. **Send fliers with messages.** Pick an opportunity, get a branded flier (portrait, square or 9:16 status) and a ready WhatsApp message, then share them together.
2. **Track the dates.** The Deadlines screen shows what is open, what closes in 3 days or less (time for a reminder), this week, later, drafts and recently closed.
3. **Know who is applying, and help.** See which startups and developers opened an application, ask how it went, and help the ones who are stuck.

Success means people find opportunities that fit them and apply before the deadline, and execs can post, share and follow up with little effort.

## Positioning

Every opportunity is checked by Collective Lab, the list is made for Nile University student startups, and it spreads through branded fliers in the Collective Lab WhatsApp groups. A generic list of startup competitions offers none of these three.

## Operating Context

- Students mostly arrive from WhatsApp, on a phone, by tapping a share link or scanning the QR code on a flier.
- Applications happen on the organiser's own page (for example a Google Form). Browsing is open to everyone; applying needs a free account. The product records who opened which application and when, then sends them to the organiser. That shows they opened it, not that they submitted it, so the product asks them how it went.
- Execs share on phones through the share sheet (flier and message together). On a computer, the flier downloads and the message is copied to paste as the caption, because WhatsApp links can't attach images.
- Opportunities come in by hand or as bulk imports (an .xlsx, .csv or .md file, or pasted Markdown or sheet cells), which are previewed row by row and land as drafts for review. Execs publish them one by one or several at once.

## Capabilities and Constraints

- Public pages: `/` board with deadline countdowns, type/sector/stage filters and search; `/o/[id]` details page with a live countdown and an Apply button. The organiser's link is not shown to signed-out visitors.
- Accounts: email and password, then a few questions asked once (startup or developer, and level, faculty and department, which "I'm not a Nile student" skips), and consent to being contacted and to apply clicks being recorded. Accounts need the database; demo mode has none, and there Apply goes straight to the organiser.
- What is stored about people: name, email, WhatsApp number, startup or developer, level, faculty, department (or that they are not a Nile student), the applications they opened and the help they asked for. Collective Lab staff with an exec login can see all of it and download it as a CSV. The consent line at sign-up and the questions themselves say so. People can change their answers, or delete their account and everything in it, on their Account page.
- Existing accounts get the questions once, at their next visit to the dashboard, at sign-in or when they apply. A listing and the Account page always open without them.
- Student dashboard, in the same frame as the admin: `/account` Home (their next deadline, applications to tell us about, picks); `/account/opportunities` their own board, where they browse and track (Browse shows their status on each listing, My applications lists everything they opened or asked for help with); `/account/settings` Account (details, startup or developer, studies, notifications, sign out, delete); `/account/notifications` from the bell. Signed-in students are sent here from `/opportunities`, and see `/o/[id]` inside it. Visitors keep the public pages.
- Admin pages: `/admin` Deadlines; `/admin/opportunities` (post, edit, open/close, delete, copy link); `/admin/import`; `/admin/flier/[id]` flier and message studio with New opportunity and Deadline reminder modes, Navy, Crimson, Light and Gold frame themes, and a QR code for the listing page on every flier; `/admin/applicants` everyone who opened an application or asked for help, with their email, level, faculty and department, and filters for level and faculty.
- Follow-up: three days after someone opens an application, the bell asks how it went (Submitted, Stuck, Didn't apply). Home in their dashboard asks too, and they can answer sooner in My applications. Stuck becomes a request for help.
- Phone notifications, for people who turn them on: a new opportunity for their type when it is published, and once a day "How did it go?" and deadlines within 2 days. They always match the bell, and nothing is sent twice. The browser's question appears only after a tap. On iPhones the site must be on the home screen first, so those steps are shown instead.
- Home screen app: opens at the student dashboard. It needs a connection and keeps no copy of any page.
- Opportunity fields: title, type, who it is for (startups, developers or both), organiser, offer (what winning is worth), eligibility, deadline, external link, sectors, stages, description, status (draft, published, closed).
- Deadlines are entered as a date and end at 23:59 Lagos time (WAT, UTC+1). All dates are shown in Lagos time.
- The public site has no links to the admin. `/admin/*` needs an exec login. Execs add and remove each other on `/admin/admins`; a new exec sets their own password from a one-time link, and someone removed is signed out straight away.
- Stack in place: Next.js 15 (App Router), Tailwind CSS 3, Neon Postgres, server actions for writes. Demo mode runs without a database.

## Brand Commitments

- Name: Collective Lab Opportunities, by Collective Lab, for Nile University. The name is singular. The old initials, CLBG, are left only where nobody reads them as a name: the web address, the repo, the package name and cookie names.
- The colours already used in the site and fliers are the official Collective Lab colours and must be kept: navy `#0B132B` (deep `#060B18`), crimson `#8B1E3F` (dark `#681B2D`) and gold `#C6A15B`.
- Logo: `public/logo.png`, used in the header and as a small mark on fliers. Without it, the "CL" mark is shown.

## Evidence on Hand

- Real opportunities entered by execs (in the database, or `.data/demo.json` in demo mode).
- No past winners, testimonials, partner logos or usage figures are available. Don't invent any.

## Product Principles

1. The deadline comes first. Always show how long is left, in Lagos time.
2. Phone and WhatsApp first: most students arrive from a shared flier, so the board and details pages must work well on phones.
3. People apply on the organiser's page. Make Apply and who can apply clear. Collect only what is needed to follow up, say plainly what is recorded, and let people delete their account and everything in it. Send few phone messages: one per person per day at most from the daily job, and one each time execs publish.
4. Sharing should take execs one step: one flier and one ready message, sent together. Both always link to the listing page, never straight to the outside form.
5. Only Collective Lab-checked opportunities are shown, and drafts stay hidden until an exec publishes them.
