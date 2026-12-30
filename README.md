# Collective Lab Opportunities (Next.js + Tailwind + Neon)

A standalone Collective Lab product with three jobs:
1. **Send fliers with messages.** Pick an opportunity, get a branded flier (portrait, square or 9:16 status) and a ready WhatsApp message, then share them together.
2. **Track the dates.** The Deadlines screen shows what is open, what closes in 3 days or less (time for a reminder), this week, later, drafts and recently closed.
3. **Know who is applying, and help.** See which startups and developers opened an application, ask how it went, and help the ones who are stuck.

Browsing is open to everyone. Applying happens on the organiser's own page (for example a Google Form) and needs a free account: the app records who opened which application and when, then sends them on. A record means they opened it, not that they submitted it. Anyone signed in can also press **Get help from Collective Lab** on a listing. Both show up for admins under **Applicants**.

## Stack
Next.js 15 (App Router, TypeScript) | Tailwind CSS 3 | Neon serverless Postgres (`@neondatabase/serverless`) | admin login with bcrypt-hashed passwords and a signed cookie (`jose`) | phone notifications with `web-push` and one daily Vercel Cron job | server actions for all writes.
All database access happens on the server, so the database URL never reaches the browser.

## Try it now (demo mode)
```bash
npm install
npm run dev
```
With no `DATABASE_URL`, sample data is kept in `.data/demo.json` and the admin needs no password. For production builds you still need `AUTH_SECRET` set.

## Go live
1. **Neon:** create a project at neon.tech and copy the connection string.
2. `cp .env.example .env.local` and fill in:
   - `DATABASE_URL` (Neon connection string)
   - `AUTH_SECRET` (run `openssl rand -base64 32`)
   - `NEXT_PUBLIC_SITE_URL` (your final address, printed on share links)
3. Create the tables: `npm run db:setup` (or paste `db/schema.sql` into the Neon SQL Editor). It is safe to run again after an update: tables and columns are added only if they are missing, so existing rows are kept.
   **Run `npm run db:setup` before deploying this version.** It adds level, faculty and department to accounts, and what phone notifications need. Without it nobody can sign up or sign in, pages fail for people who are signed in, and Applicants does not open.
4. Create the first exec's login (min 10 characters):
   ```bash
   npm run admin:create -- you@example.com 'a-strong-password'
   ```
   That exec adds the others on `/admin/admins`. Running this again for an existing email resets that password, which is the way back in if every admin is locked out.
5. Deploy to Vercel: import the repo and add the same three environment variables. `NEXT_PUBLIC_SITE_URL` must be your real `https://` address: every WhatsApp message, flier and QR code uses it.
6. **Phone notifications:** run `npm run push:keys` once and add what it prints on Vercel, for **Production only**, so a preview can never message real people:

   | Variable | What it is |
   |---|---|
   | `VAPID_PUBLIC_KEY` | Tells phones who is sending. Not secret |
   | `VAPID_PRIVATE_KEY` | Signs every message. Secret |
   | `CRON_SECRET` | Lets Vercel start the daily job, and nobody else. Secret |

   Do not change the VAPID keys later: every phone would have to turn notifications on again. Settle the web address before you invite people to add the app, because home screen apps and permissions do not move to a new one. Until the keys are there, "Turn on notifications" is hidden and nothing is sent.

## Tests
```bash
npm test           # all tests, against a Postgres that runs in memory
npm run test:app   # the site on http://localhost:3100 with sample listings and the same kind of database
```
Neither one reads `DATABASE_URL`, and both refuse to connect to Neon, so the live database is never touched. `npm run test:app` starts empty each time; the admin login is `exec@test.local` with the password `test-password-1`.

## Pages
- `/` public board with deadline countdowns, type/sector/stage filters and search, plus "Picked for you" for people who are signed in
- `/opportunities` the full board for visitors (signed-in students are sent to `/account/opportunities`) | `/o/[id]` details page with live countdown, Apply now and Get help from Collective Lab | `/o/[id]/apply` records that a signed-in person opened the application, then sends them to the listing's saved link
- `/account` the student dashboard: Home (next deadline, "How did it go?" questions, picks) | `/account/opportunities` their own board: Browse, and My applications at `?view=mine` | `/account/settings` Account | `/account/sign-in`, `/account/sign-up` | `/account/welcome` the questions after sign-up, asked once: startup or developer, and level, faculty and department | `/account/notify` then "Turn on notifications", which can be skipped | `/account/notifications` what the bell opens | `/account/reset/[token]` one-time set-password link
- `/admin` Deadlines | `/admin/opportunities` manage (post, edit, open/close, delete, copy link, publish several drafts at once) | `/admin/import` (upload .xlsx, .csv or .md, or paste Markdown or sheet cells; rows are previewed before saving) | `/admin/flier/[id]` flier + message studio (New opportunity and Deadline reminder modes; Navy, Crimson, Light and Gold frame themes; every flier carries a QR code that opens the listing page) | `/admin/applicants` Applicants (everyone who opened an application or asked for help, and totals by opportunity) | `/admin/admins` Admins (add, remove, password links, change your own password) | `/admin/set-password/[token]` where those links lead

## Accounts and applicant tracking
Needs `DATABASE_URL`: in demo mode these pages show a short note instead, because demo mode lets anyone into the admin area, and Apply now goes straight to the organiser.
- **Students** sign up with name, email, WhatsApp number, a password (8 or more characters) and a consent tick, then say whether they are a startup or a developer, and give their level, faculty and department or tick "I'm not a Nile student". The tick covers being contacted, and having their details and the applications they open stored where Collective Lab staff can see them. Accounts from before these questions get them once: at sign-in, when they apply, or at their next visit to the dashboard. Everyone can change their answers in **Account**. Passwords are stored as bcrypt hashes. Sign-up, sign-in and requests are rate limited in memory, and sign-up has a hidden field that turns away bots.
- **Apply now** asks signed-out visitors to sign up or sign in, then brings them back to the same listing. For signed-in people it keeps one record per person per listing, with the time they first opened it. Closed and draft listings record nothing. The organiser's link is never sent to signed-out visitors.
- **How did it go?** Three days after someone opens an application, the bell and their Home page ask: Submitted, Stuck or Didn't apply. They can also answer sooner in My applications. Stuck sends the execs a request for help. The bell also shows new listings for their type, and reminds them 2 days before a deadline if they opened the application and have not said they submitted it.
- **Get help** sends one request per person per opportunity: student or startup, team name, idea and the help needed. **My applications**, on their Opportunities page, lists everything they opened or asked about. **Account** lets them delete their account with everything in it.
- **Applicants** (admins): see who opened what, when, and how it went. Each person's email, level, faculty and department are on their card and in the CSV. Filter by answer, startup or developer, level, faculty, opportunity, help stage and help needed, or switch to totals by opportunity. For requests, set the stage (New, Helping, Submitted, Won, Not selected), the assigned exec and private notes. Students never see notes or the assigned exec. Message on WhatsApp, add a person by hand, download a CSV.
- **Faculties and departments** are one list in `src/lib/studies.ts`, taken from the faculty pages on nileuniversity.edu.ng, which list courses rather than departments. Edit that file to change the choices. The levels are there too, but a new level also needs the check on the `level` column in `db/schema.sql` changed. "Other" lets people type a department that is missing, and accounts keep what they saved.
- **Forgotten passwords:** confirm the person on their saved WhatsApp number, then make a one-time link on their record (it works once, for 1 hour) and send it on WhatsApp. People added by hand use the same link to set their first password.
- **Sessions** carry a role. Admins and students have separate cookies, and admin pages, server actions and the CSV download accept only an admin session, so a student can never reach `/admin`. An admin session is also checked against the account on every page, action and download: it ends when that admin is removed or their password changes. Sessions from before this check are refused, so admins sign in once more.
- **Admins** are managed on `/admin/admins`. Every admin has the same access, including adding and removing others. Someone new gets a link to set their own password (it works once, for 24 hours), and so does an admin who forgot theirs. Links are signed, not stored: they stop working once a password is set, or when the person is removed. Nobody can remove themselves, so there is always one admin left.

## Phone notifications
Phone messages come from the bell: anything sent to a phone is also in the bell, and nothing is sent twice.
- **When something is sent.** Publishing a listing for the first time tells the people it is for, once. Editing, closing or publishing it again sends nothing. **Publish drafts** on `/admin/opportunities` publishes several together and sends each person one message. Once a day, a job sends "How did it go?" and deadlines that are 2 days away or less, as one message per person. Moving a deadline later reminds people again before the new one.
- **The daily job** is `/api/daily`, set in `vercel.json` for 08:00 UTC (09:00 in Lagos). On Vercel's free plan it can start at any time in that hour. It only answers requests that carry `CRON_SECRET`.
- **Turning it on.** People are asked after sign-up, on Home and in Account. The browser's own question appears only when they tap the button. iPhones and iPads need iOS 16.4 or later and the site added to the home screen first, so they see those steps instead.
- **What is stored** for each device: the address and two keys its browser gives out for messages, and whose it is. It is removed when they turn it off, sign out, delete their account or someone else signs in there, and when the push service says the device is gone.
- **If sending fails**, publishing still works, the problem is in the Vercel logs, and the item stays in the bell. It is not sent again.
- **Home screen app:** `src/app/manifest.ts` and `public/sw.js`. The service worker only shows messages. It keeps no pages, so nothing signed-in is stored and the app needs a connection.
- **Icons** are made from `public/logo.png` by `node scripts/make-icons.mjs`. The logo is 80 by 80, so the largest icons look a little soft. Put in one of 512 pixels or more and run it again.

## Sharing to WhatsApp
WhatsApp links cannot attach images. On a phone, **Share flier + message** opens the share sheet with both, so choose WhatsApp and then the group. On a computer it downloads the flier and copies the message to paste as the caption.

## Import file format
Upload a file, or paste Markdown or cells copied from Excel or Google Sheets. The page works out which was pasted (`src/lib/import.ts`).

Sheet, CSV or pasted cells: first row headers. Recognised: Title, Type, Organiser, Offer (or Prize), Eligibility, Deadline, Link, For (Startups, Developers or Both; Both if left out), Sectors, Stages, Description. Dates are read day first (31/12/2026, 31/12/26) or written out (31 December 2026), and need a year. Markdown: one `## Title` heading per opportunity followed by `Key: value` lines. The preview shows every row: those without a title or a readable deadline are skipped, and missing links, passed deadlines and unused columns are pointed out. Up to 200 are saved at a time, as drafts for review.

## Notes
- Deadlines are entered as a date and end at 23:59 Lagos time (WAT, UTC+1). All dates are shown in Lagos time.
- `/admin/*` is protected by middleware (`src/middleware.ts`), and every admin page and server action checks for a current admin on its own. A new admin page must start with `await adminPage()`, because the layout does not run again between pages; `tests/admins.test.ts` fails if one does not.
- Login attempts are rate limited in memory (`src/lib/ratelimit.ts`), per 15 minutes: 5 failed attempts per IP + email, and per IP 20 for admins and 100 for students, counted apart so students cannot lock an admin out. Sign-ups are limited to 60 an hour per IP, because everyone on campus Wi-Fi can share one. On Vercel each server instance keeps its own count and a cold start resets it, so this slows guessing but is not a hard guarantee. For a hard limit, add a Vercel Firewall rate-limit rule on `/admin/login`.
- Logo: put the file at `public/logo.png`. It is used in the header and as a small mark on fliers; without it the "CL" mark is shown. The file is detected when the site builds or `npm run dev` starts, so restart the dev server after adding it.
