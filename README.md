# Collective Labs Opportunities (Next.js + Tailwind + Neon)

A standalone Collective Labs product with three jobs:
1. **Send fliers with messages.** Pick an opportunity, get a branded flier (portrait, square or 9:16 status) and a ready WhatsApp message, then share them together.
2. **Track the dates.** The Deadlines screen shows what is open, what closes in 3 days or less (time for a reminder), this week, later, drafts and recently closed.
3. **Know who is applying, and help.** See which startups and developers opened an application, ask how it went, and help the ones who are stuck.

Browsing is open to everyone. Applying happens on the organiser's own page (for example a Google Form) and needs a free account: the app records who opened which application and when, then sends them on. A record means they opened it, not that they submitted it. Anyone signed in can also press **Get help from Collective Labs** on a listing. Both show up for admins under **Applicants**.

> **Status, 28 December 2026:** this design is approved and being built, see `docs/superpowers/specs/2026-12-28-signup-apply-tracking-design.md`. Until step 1 lands, Apply still opens the organiser's page without an account and records nothing.

## Stack
Next.js 15 (App Router, TypeScript) | Tailwind CSS 3 | Neon serverless Postgres (`@neondatabase/serverless`) | admin login with bcrypt-hashed passwords and a signed cookie (`jose`) | server actions for all writes.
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
3. Create the tables: `npm run db:setup` (or paste `db/schema.sql` into the Neon SQL Editor). It is safe to run again after an update: every table is created only if it does not exist, so existing rows are kept.
4. Create each exec's login (min 10 characters):
   ```bash
   npm run admin:create -- you@example.com 'a-strong-password'
   ```
   Run it again for each exec. Running it for an existing email resets that password.
5. Deploy to Vercel: import the repo and add the same three environment variables. No other setup needed.

## Pages
- `/` public board with deadline countdowns, type/sector/stage filters and search
- `/opportunities` the full board | `/o/[id]` details page with live countdown, Apply (your link) and Get help from Collective Labs
- `/account` My applications | `/account/sign-in`, `/account/sign-up` | `/account/reset/[token]` one-time set-password link
- `/admin` Deadlines | `/admin/opportunities` manage (post, edit, open/close, delete, copy link) | `/admin/import` (.xlsx, .csv, .md) | `/admin/flier/[id]` flier + message studio (New opportunity and Deadline reminder modes; Navy, Crimson, Light and Gold frame themes; every flier carries a QR code that opens the listing page) | `/admin/applicants` Applicants (filters, stages, assigned exec, private notes, WhatsApp, add by hand, CSV, password links)

## Accounts and applicant tracking
Needs `DATABASE_URL`: in demo mode these pages show a short note instead, because demo mode lets anyone into the admin area.
- **Students** sign up with name, email, WhatsApp number, a password (8 or more characters) and a consent tick. Passwords are stored as bcrypt hashes. Sign-up, sign-in and requests are rate limited in memory, and sign-up has a hidden field that turns away bots.
- **Get help** sends one request per person per opportunity: student or startup, team name, idea and the help needed. **My applications** lists them with their stage; students can mark one as submitted or delete their account (which deletes their requests).
- **Applicants** (admins): filter by opportunity, stage and help needed; set the stage (New, Helping, Submitted, Won, Not selected), the assigned exec and private notes. Students never see notes or the assigned exec. Message on WhatsApp, add a person by hand, download a CSV.
- **Forgotten passwords:** confirm the person on their saved WhatsApp number, then make a one-time link on their record (it works once, for 1 hour) and send it on WhatsApp. People added by hand use the same link to set their first password.
- **Sessions** carry a role. Admins and students have separate cookies, and admin pages, server actions and the CSV download accept only an admin session, so a student can never reach `/admin`. Sessions from before this change carry no role, so admins sign in once more.

## Sharing to WhatsApp
WhatsApp links cannot attach images. On a phone, **Share flier + message** opens the share sheet with both, so choose WhatsApp and then the group. On a computer it downloads the flier and copies the message to paste as the caption.

## Import file format
Sheet or CSV: first row headers. Recognised: Title, Type, Organiser, Offer (or Prize), Eligibility, Deadline, Link, Sectors, Stages, Description. Dates like 31/12/2026 are read day/month/year. Markdown: one `## Title` heading per opportunity followed by `Key: value` lines. Imports land as drafts for review.

## Notes
- Deadlines are entered as a date and end at 23:59 Lagos time (WAT, UTC+1). All dates are shown in Lagos time.
- `/admin/*` is protected by middleware (`src/middleware.ts`), the admin layout and every server action, each checking for an admin session on its own.
- Login attempts are rate limited in memory (`src/lib/ratelimit.ts`): 5 failed attempts per IP + email and 20 per IP, per 15 minutes. On Vercel each server instance keeps its own count and a cold start resets it, so this slows guessing but is not a hard guarantee. For a hard limit, add a Vercel Firewall rate-limit rule on `/admin/login`.
- Logo: put the file at `public/logo.png`. It is used in the header and as a small mark on fliers; without it the "CL" mark is shown. The file is detected when the site builds or `npm run dev` starts, so restart the dev server after adding it.
