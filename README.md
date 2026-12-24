# Collective Labs Opportunities (Next.js + Tailwind + Neon)

A standalone Collective Labs product with two jobs:
1. **Send fliers with messages.** Pick an opportunity, get a branded flier (portrait, square or 9:16 status) and a ready WhatsApp message, then share them together.
2. **Track the dates.** The Deadlines screen shows what is open, what closes in 3 days or less (time for a reminder), this week, later, drafts and recently closed.

It does not track students or applications. Students use the apply link printed on the flier (for example your Google Form).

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
3. Create the tables: `npm run db:setup` (or paste `db/schema.sql` into the Neon SQL Editor).
4. Create each exec's login (min 10 characters):
   ```bash
   npm run admin:create -- you@example.com 'a-strong-password'
   ```
   Run it again for each exec. Running it for an existing email resets that password.
5. Deploy to Vercel: import the repo and add the same three environment variables. No other setup needed.

## Pages
- `/` public board with deadline countdowns, type/sector/stage filters and search
- `/o/[id]` details page with live countdown and an Apply button (your link)
- `/admin` Deadlines | `/admin/opportunities` manage (post, edit, open/close, delete, copy link) | `/admin/import` (.xlsx, .csv, .md) | `/admin/flier/[id]` flier + message studio (New opportunity and Deadline reminder modes; Navy, Crimson, Light and Gold frame themes; every flier carries a QR code for the apply link)

## Sharing to WhatsApp
WhatsApp links cannot attach images. On a phone, **Share flier + message** opens the share sheet with both, so choose WhatsApp and then the group. On a computer it downloads the flier and copies the message to paste as the caption.

## Import file format
Sheet or CSV: first row headers. Recognised: Title, Type, Organiser, Offer (or Prize), Eligibility, Deadline, Link, Sectors, Stages, Description. Dates like 31/12/2026 are read day/month/year. Markdown: one `## Title` heading per opportunity followed by `Key: value` lines. Imports land as drafts for review.

## Notes
- Deadlines are entered as a date and end at 23:59 Lagos time (WAT, UTC+1). All dates are shown in Lagos time.
- `/admin/*` is protected by middleware and every write also re-checks the session on the server.
- Login attempts are rate limited in memory (`src/lib/ratelimit.ts`): 5 failed attempts per IP + email and 20 per IP, per 15 minutes. On Vercel each server instance keeps its own count and a cold start resets it, so this slows guessing but is not a hard guarantee. For a hard limit, add a Vercel Firewall rate-limit rule on `/admin/login`.
- Logo: put the file at `public/logo.png`. It is used in the header and as a small mark on fliers; without it the "CL" mark is shown. The file is detected when the site builds or `npm run dev` starts, so restart the dev server after adding it.
