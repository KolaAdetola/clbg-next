# Sign-up, Apply Tracking and Follow-up (step 1) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Applying needs an account, every Apply tap is recorded once per person per opportunity, people are asked how it went, and admins see it all in one list.

**Architecture:** Extend the existing accounts code (`src/lib/auth.ts`, `src/lib/applicants.ts`, `src/app/account`). Apply becomes a POST form to `/o/[id]/apply`, which records the click and answers with a redirect to the saved link. Clicks and bell items live in two new tables. Bell items are created when a signed-in person loads a page, by an insert that is safe to repeat, so step 2's daily job can reuse it.

**Tech Stack:** Next.js 15 App Router, Tailwind 3, Neon Postgres. New dev-only packages: `vitest` and `@electric-sql/pglite` (a real Postgres that runs in memory). Nothing new ships to the browser.

**Spec:** `docs/superpowers/specs/2026-12-28-signup-apply-tracking-design.md`, build order step 1 only.

## Global Constraints

- No home screen app, service worker, push notifications, daily job, emails or file uploads in this plan.
- Never connect to the live database. Tests use PGlite; the guard in Task 1 refuses every `neon.tech` host. Do not run `npm run db:setup` or `npm run dev` with the values in `.env.local`.
- Commit locally after each task. **Do not push.**
- Reuse the tokens and classes in `tailwind.config.ts` and `src/app/globals.css` (`.btn`, `.panel`, `.card`, `.chip`, `.pill`, `.kicker`, `.notice`, `.tablewrap`). White panels on the light grey page, hairline borders, crimson accent, very little navy and gold. Manrope headings, Inter body. No new fonts, colours, gradients or UI library.
- Use frontend-design and impeccable on every new or changed screen, within the look above.
- Every new or changed screen: 390px and 1440px wide, no sideways scroll, touch targets at least 44px high (back links and footer links are 17px and 40px today).
- `db/schema.sql` is split on `;` at the end of a line: one statement at a time, no `do $$` blocks, no comment after a `;`. It must be safe to run twice on a database with data.
- Demo mode (no `DATABASE_URL`): no accounts, no bell, and Apply is a plain link straight to the organiser.
- A click means "opened the application". Never call it "applied" on any screen.

## Decisions made in this plan

1. After signing up from Apply, people land on the listing and tap Apply again. It does not open by itself.
2. "Picked for you" is up to 3 open listings: ones for their exact type first, then Both, soonest deadline first.
3. "New opportunity" bell items cover only listings published after the person agreed to the new consent, so nobody starts with a backlog.
4. The bell opens a page, `/account/notifications`, not a pop-up. It is simpler on phones and keeps the history.
5. "Stuck" is offered only while the listing is open, because Collective Labs cannot help with a closed one.
6. "Submitted" is one fact: marking it on the follow-up, the help request or the admin record updates the others.
7. Sign-up limit goes from 5 to 60 completed sign-ups an hour per connection. Student and admin sign-in failures are counted separately.

## Review Focus

1. **Many people on one campus or mobile connection:** the 6th sign-up in an hour is refused today, and 20 student mistakes lock out admins. Both must work. (Task 2)
2. **Editing a published listing, or running `db:setup` again:** must not announce it as new. (Tasks 1 and 6)
3. **Someone already marked Submitted, Won or Not selected:** must not be asked "How did it go?" or reminded of the deadline. (Task 6)
4. **A listing that closes, or an account deleted on another phone, between loading the page and tapping:** no record, no error page. (Task 4)
5. **People added by hand, with no type, consent or WhatsApp number:** the admin list shows them without a broken WhatsApp link. (Task 7)

## File map

| File | Responsibility |
|---|---|
| `tests/support/neon-local.mjs`, `guard.mjs`, `setup.ts`; `scripts/test-app.mjs` | In-memory Postgres for tests, block on real Neon hosts, `npm run test:app` on port 3100 |
| `src/lib/clicks.ts` (new) | Apply records, answers, where Apply leads |
| `src/lib/notifications.ts` (new) | Bell items: create, list, count, mark read |
| `src/lib/picks.ts` (new) | "Picked for you" |
| `src/lib/applicants.ts`, `people.ts`, `auth.ts`, `request-info.ts`, `ratelimit.ts`, `db.ts`, `util.ts` | Extended, not replaced |
| `src/app/account/welcome/page.tsx`, `src/app/account/notifications/page.tsx`, `src/app/o/[id]/apply/route.ts` (new) | The question, the bell page, the Apply step |

---

### Task 1: Test database, schema and publish date

**Files:** Create the four support files above, `vitest.config.ts`, `tests/schema.test.ts`. Modify `package.json`, `db/schema.sql`, `src/lib/types.ts`, `src/lib/db.ts`.

**Interfaces:**
- Produces: test helpers `q(text)`, `resetDb()`, `makeOpp(over?)`, `makeStudent(over?)`, `signInAs('student' | 'admin', row)`; `Opportunity.audience: 'startup' | 'developer' | 'both'`, `Opportunity.published_at: string | null`.

- [ ] **Step 1: Build the harness.** `neon-local.mjs` answers the Neon driver's HTTP format from PGlite. `setup.ts` sets `DATABASE_URL=postgres://test:test@db.localtest.me/test`, sends that host to PGlite in the same process, throws on any other host, loads `db/schema.sql`, stubs `server-only` and `next/cache`, and backs `next/headers` with an in-memory cookie jar. `test-app.mjs` starts the same database over HTTP with sample rows and runs `next dev -p 3100`, with `guard.mjs` preloaded.
- [ ] **Step 2: Write the failing tests**

```ts
it('refuses a real Neon host', async () => { await expect(fetch('https://api.x.neon.tech/sql')).rejects.toThrow('Blocked') })
it('is safe to run twice and dates old listings from when they were added', async () => {
  // insert a published and a draft row using only the old columns, then run the schema again
  expect(published.published_at).toEqual(published.created_at); expect(draft.published_at).toBeNull()
  expect(published.audience).toBe('both')
})
it('sets the publish date once', async () => {
  // draft: null. setStatus published: set. saveOpportunity with a new title, then close and reopen: unchanged
})
```

- [ ] **Step 3:** Run `npx vitest run tests/schema.test.ts`. Expected: FAIL, column "audience" does not exist.
- [ ] **Step 4: Add to `db/schema.sql`**

```sql
alter table students add column if not exists kind text check (kind in ('startup','developer'));
alter table students add column if not exists tracking_consent_at timestamptz;
alter table opportunities add column if not exists audience text not null default 'both' check (audience in ('startup','developer','both'));
alter table opportunities add column if not exists published_at timestamptz;
update opportunities set published_at = created_at where published_at is null and status <> 'draft';
create table if not exists apply_clicks (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references students(id) on delete cascade,
  opportunity_id uuid not null references opportunities(id) on delete cascade,
  clicked_at timestamptz not null default now(),
  answer text check (answer in ('submitted','stuck','didnt_apply')),
  answered_at timestamptz,
  stuck_note text,
  unique (student_id, opportunity_id)
);
create index if not exists apply_clicks_opportunity_idx on apply_clicks (opportunity_id);
create table if not exists notifications (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references students(id) on delete cascade,
  opportunity_id uuid not null references opportunities(id) on delete cascade,
  kind text not null check (kind in ('follow_up','new_opportunity','deadline')),
  created_at timestamptz not null default now(),
  read_at timestamptz,
  unique (student_id, opportunity_id, kind)
);
```

- [ ] **Step 5:** In `src/lib/db.ts`, save `audience` and set `published_at` to `coalesce(published_at, now())` whenever the status becomes published, in both `saveOpportunity` and `setStatus`. Demo rows without an audience read as `both`.
- [ ] **Step 6:** Run `npm test`. Expected: PASS. Commit: `Test database, audience and publish date`.

### Task 2: Session, return address and limits

**Files:** Modify `src/lib/people.ts`, `src/lib/request-info.ts`, `src/lib/ratelimit.ts`, `src/lib/auth.ts`, `src/app/account/actions.ts`. Test: `tests/session.test.ts`.

**Interfaces:**
- Produces: `KINDS = [['startup','Startup'],['developer','Developer']]` and `type Kind` in `people.ts`; `safeNext(n?): string` (stricter); `currentStudent(): Promise<StudentRow | null>` in `auth.ts`, cached per request; `StudentRow` gains `kind: Kind | null` and `tracking_consent_at: string | null`; `isReady(s: StudentRow): boolean` (both set); `afterSignIn(s: StudentRow, next?: string): string`.

- [ ] **Step 1: Write the failing tests**

```ts
it.each(['//evil.com', '/.//evil.com', '/a/..//evil.com', '/\\evil.com', 'https://evil.com', 'javascript:alert(1)', '/admin', '/x/../admin', ''])
  ('does not follow %s', (n) => expect(safeNext(n)).toBe('/account'))
it('keeps a listing', () => expect(safeNext(`/o/${ID}`)).toBe(`/o/${ID}`))
it('asks the question first, then returns to the listing', () => {
  expect(afterSignIn(notReady, `/o/${ID}`)).toBe(`/account/welcome?next=${encodeURIComponent(`/o/${ID}`)}`)
  expect(afterSignIn(ready, `/o/${ID}`)).toBe(`/o/${ID}`)
})
it('lets 60 people sign up from one connection in an hour, and stops the 61st')
it('does not count a sign-up that failed on a typo')
it('still lets an admin sign in after 20 failed student sign-ins from the same connection')
it('refuses a student session everywhere in the admin', async () => {
  // student cookie, then the same token copied into clbg_admin: middleware sends both to /admin/login
  // every exported action in src/app/actions.ts (except loginAction, logoutAction) and applicants/actions.ts rejects,
  // found by looping over the module exports so new ones are covered; the CSV route answers 401
})
```

- [ ] **Step 2:** Run `npx vitest run tests/session.test.ts`. Expected: the redirect, limit and `afterSignIn` tests FAIL; the admin refusal test PASSES already (it guards what exists).
- [ ] **Step 3: Implement.** `safeNext` resolves the path with `new URL(n, 'http://x')`, and rejects a changed host, `//` anywhere in the resolved path, and `/admin`. Count sign-ups after validation. Student failures use their own connection counter, limit 100.
- [ ] **Step 4:** Run `npm test`. Expected: PASS. Commit: `Stricter return addresses, fairer limits`.

### Task 3: The question, consent and existing accounts

**Files:** Create `src/app/account/welcome/page.tsx`, `src/components/WelcomeForm.tsx`, `src/components/KindPicker.tsx`. Modify `src/lib/people.ts`, `src/lib/applicants.ts`, `src/app/account/actions.ts`, `src/app/account/page.tsx`, `src/app/account/sign-in/page.tsx`, `src/app/account/sign-up/page.tsx`, `src/components/AccountForms.tsx`, `src/components/Header.tsx`, `NavBar.tsx`, `MobileMenu.tsx`, `src/app/layout.tsx`. Test: `tests/welcome.test.ts`.

**Interfaces:**
- Consumes: `Kind`, `KINDS`, `afterSignIn`, `currentStudent`, `isReady`.
- Produces: `welcomeAction({ kind, consent, next })` and `setKindAction(kind)`, both returning `Result`; `saveWelcome(id: string, kind: Kind): Promise<void>`.

- [ ] **Step 1: Write the failing tests**

```ts
it('sign-up from Apply: question, then the same listing', async () => {
  expect((await signUpAction({ ...valid, next: `/o/${ID}` })).next).toBe(`/account/welcome?next=${encodeURIComponent(`/o/${ID}`)}`)
  expect((await welcomeAction({ kind: 'startup', consent: false, next: `/o/${ID}` })).next).toBe(`/o/${ID}`)
})
it('sign-up stores both consents')
it('an existing account must tick the new consent once', async () => {
  expect((await welcomeAction({ kind: 'developer', consent: false })).ok).toBe(false)   // tracking_consent_at is null
  expect((await welcomeAction({ kind: 'developer', consent: true })).ok).toBe(true)
  // signing in again goes straight to the page asked for
})
it('rejects any other type, and setKindAction changes it later')
```

- [ ] **Step 2:** Run it. Expected: FAIL, `welcomeAction` is not exported.
- [ ] **Step 3: Implement the logic**, with this copy in `people.ts`:
  - Sign-up consent: "I agree that Collective Labs admins can see the details I give here and which applications I open from this site, and contact me by email or WhatsApp about them."
  - The welcome page shows the same text to accounts whose `tracking_consent_at` is null.
- [ ] **Step 4: Build the screens** (frontend-design, impeccable). Welcome: `AuthCard`, heading "Are you a startup or a developer?", two large single-choice options, "You can change this in your account." Account page: the same choice under "Your account". Header: a slim strip like the WhatsApp one, linking to `/account/welcome`, for signed-in people who are not ready, so existing sessions are asked at their next visit. Navigation: "Sign in" when signed out and the database is on. Sign-up intro when coming from a listing: "You need a free account to apply. You will come straight back to the opportunity."
- [ ] **Step 5:** Run `npm test`, then check the screens in `npm run test:app` at both widths. Commit: `Ask startup or developer, and the new consent`.

### Task 4: Apply goes through the app

**Files:** Create `src/lib/clicks.ts`, `src/app/o/[id]/apply/route.ts`, `src/components/ApplyButton.tsx`. Modify `src/app/o/[id]/page.tsx`, `src/app/account/page.tsx`, `src/lib/board.ts`, `src/lib/types.ts`, `src/lib/people.ts`, `src/lib/util.ts`, `src/lib/flier.ts`, `src/components/OppForm.tsx`, `src/components/RowActions.tsx`. Test: `tests/apply.test.ts`, `tests/share.test.ts`.

**Interfaces:**
- Consumes: `currentStudent`, `isReady`, `StudentRow`.
- Produces: `ANSWERS = [['submitted','Submitted'],['stuck','Stuck'],['didnt_apply',"Didn't apply"]]` and `type Answer` in `people.ts`; `flierLink(o): string | null` in `util.ts` (null before the listing is saved); `applyTarget(opportunityId: string, s: StudentRow | null): Promise<string>`; `recordClick(studentId: string, opportunityId: string): Promise<void>`; `clickFor(studentId: string, opportunityId: string): Promise<{ clicked_at: string; answer: Answer | null } | null>`; `type PublicOpportunity = Omit<Opportunity, 'external_url'>`, now returned by `publicList()`.

- [ ] **Step 1: Write the failing tests**

```ts
it('records who, what and when, then opens the saved link', async () => {
  const r = await POST(req, { params: Promise.resolve({ id }) })
  expect([r.status, r.headers.get('location')]).toEqual([303, 'https://forms.gle/open1']); expect(await clicks()).toHaveLength(1)
})
it('keeps one record and the first date when tapped twice, also at the same moment')   // Promise.all of two POSTs
it.each(['closed', 'draft', 'past its deadline', 'without a link'])('%s: back to the listing, no record')
it('recordClick itself refuses closed, draft and past listings')
it('signed out or deleted account: /account/sign-up?next=<listing>, no record')
it('has not answered the question: /account/welcome?next=<listing>, no record')
it('ignores ?next=, ?url= and any posted address')
it('GET goes to the listing and records nothing')
it('demo mode: the organiser link, no record')
it('publicList() has no external_url')
it('WhatsApp message (new and reminder) and flier QR use the listing page', () => {
  expect(whatsappCaption(o, mode)).toContain(`/o/${o.id}`); expect(whatsappCaption(o, mode)).not.toContain('forms.gle')
  expect(flierLink(o)).toBe(oppLink(o.id))
})
```

- [ ] **Step 2:** Run both files. Expected: FAIL, module `clicks` not found and the caption contains `forms.gle`.
- [ ] **Step 3: Implement.** `recordClick` is one `insert ... select ... from opportunities where status = 'published' and deadline > now() on conflict do nothing`. The route answers 303 with a relative `Location` for our pages and `Referrer-Policy: no-referrer`. Delete `applyLink`; `flierLink(o)` moves into `util.ts` and `flier.ts` uses it for both the QR code and the printed address.
- [ ] **Step 4: Build the screens** (frontend-design, impeccable). Signed out, "Apply now" links to sign-up with the listing as `next`, with "You need a free account to apply." Signed in, it is a `<form method="post" target="_blank" rel="noreferrer">`: phones block tabs opened from script. The page refreshes when the person returns to it and shows "You opened this application on 28 December." Under the button: "Collective Labs can see that you opened it, not what you send." My applications uses the same button. The link hint in the post form becomes "Where Apply now leads. Fliers and messages carry the listing page instead." Delete warnings mention apply records.
- [ ] **Step 5:** Run `npm test`. Then, in `npm run test:app`, confirm that the signed-out page source of `/`, `/opportunities` and `/o/[id]` does not contain `forms.gle`. Commit: `Apply is recorded and opens from the listing page`.

### Task 5: Who it is for, and Picked for you

**Files:** Create `src/lib/picks.ts`, `src/components/PickedForYou.tsx`. Modify `src/lib/people.ts`, `src/lib/util.ts` (import), `src/app/actions.ts`, `src/components/OppForm.tsx`, `ImportClient.tsx`, `BoardClient.tsx`, `src/app/opportunities/page.tsx`, `src/app/(board)/page.tsx`, `src/app/o/[id]/page.tsx`. Test: `tests/picks.test.ts`.

**Interfaces:**
- Produces: `AUDIENCES = [['startup','Startups'],['developer','Developers'],['both','Both']]`; `parseAudience(v: unknown): Audience`; `picksFor(list: PublicOpportunity[], kind: Kind | null, max = 3): PublicOpportunity[]`.

- [ ] **Step 1: Write the failing tests**

```ts
it('puts their type first, then Both, soonest first, and never the other type', () => {
  expect(picksFor([bothIn2, startupIn9, developerIn1, startupIn5, closedStartup], 'startup').map((o) => o.id)).toEqual(['startupIn5', 'startupIn9', 'bothIn2'])
})
it('is empty for signed-out people')
it.each([['Startups', 'startup'], ['developer', 'developer'], ['Both', 'both'], ['', 'both'], ['students', 'both']])('import reads "%s"')
it('import reads a "For" column and a "For:" line, and "By" still means organiser')
it('saving keeps a valid audience and turns anything else into both')
```

- [ ] **Step 2:** Run it. Expected: FAIL, module `picks` not found.
- [ ] **Step 3: Implement.** Import headings: `for`, `audience`, `who it is for`.
- [ ] **Step 4: Build the screens** (frontend-design, impeccable). Post form: "For" with three choices in "Who it is for". Import: a "For" column in the preview and the format help. Board, signed in with no filter: "Picked for you", then "Everything else" with the rest, no repeats. Any search or filter shows one plain list, so counts stay true. Home: "Picked for you" above "Open now". Listing: "For" in the details.
- [ ] **Step 5:** Run `npm test`, check both widths. Commit: `Startup and developer listings, Picked for you`.

### Task 6: How did it go, and the bell

**Files:** Create `src/lib/notifications.ts`, `src/app/account/notifications/page.tsx`, `src/components/Bell.tsx`, `src/components/HowDidItGo.tsx`. Modify `src/lib/clicks.ts`, `src/lib/applicants.ts`, `src/app/account/actions.ts`, `src/app/account/page.tsx`, `src/app/layout.tsx`, `Header.tsx`, `NavBar.tsx`. Test: `tests/followup.test.ts`.

**Interfaces:**
- Consumes: `ANSWERS`, `Answer`, `recordClick`, `currentStudent`.
- Produces: `myApplications(studentId)`, one row per opportunity from clicks and requests together; `answerAction(opportunityId: string, answer: 'submitted' | 'didnt_apply')`; `stuckAction(opportunityId: string, { help: string[], note: string })`; `syncNotifications(studentId)`, `listNotifications(studentId)`, `unreadCount(studentId)`, `markReadAction()`.

- [ ] **Step 1: Write the failing tests** (move `clicked_at`, `deadline` and `published_at` with SQL)

```ts
it('asks 3 days after the click, not before, and only once')            // 71h: none. 73h: one. Sync twice: still one
it('does not ask when answered, or when the request is Submitted, Won or Not selected')
it('reminds within 2 days of the deadline unless submitted')            // 49h: none. 47h: one. Submitted, or closed: none
it('announces listings for their type or Both, published after they agreed')
it('does not announce the other type, drafts, or an old listing that was edited')
it('Submitted also moves an open help request to Submitted, and the other way round')
it('Stuck needs at least one kind of help and creates a help request', async () => {
  await stuckAction(id, { help: ['Pitch deck'], note: 'Slide 3' })
  expect(await request()).toMatchObject({ stage: 'New', help: ['Pitch deck'] }); expect(await click()).toMatchObject({ answer: 'stuck', stuck_note: 'Slide 3' })
})
it('Stuck adds to an existing request instead of failing')              // help lists joined, stage and notes kept
it('Stuck is refused on a closed listing, and nobody can answer for a listing they never opened')
it('reading clears the count and keeps the history')
it('deleting the account deletes its clicks and bell items')
```

- [ ] **Step 2:** Run it. Expected: FAIL, module `notifications` not found.
- [ ] **Step 3: Implement.** `syncNotifications` is three `insert ... select ... on conflict do nothing` in one `sql.transaction`. `created_at` is when each became due (click + 3 days, deadline - 2 days or the click if later, `published_at`), so the history reads in true order. The layout runs sync and count only for a signed-in student.
- [ ] **Step 4: Build the screens** (frontend-design, impeccable). Bell: 44px link in the top bar at every width, unread count in the label and as a small crimson badge. Notifications page: newest first, the follow-up answered in place with "How did it go?" and **Submitted**, **Stuck (I need help)**, **Didn't apply**; Stuck opens the help choices and an optional note. My applications lists opened applications too, with the same control and a way to change the answer.
- [ ] **Step 5:** Run `npm test`, check both widths and keyboard use. Commit: `Follow-up question and notifications bell`.

### Task 7: Applicants, one list

**Files:** Modify `src/lib/applicants.ts`, `src/lib/people.ts`, `src/app/admin/(panel)/applicants/page.tsx`, `[id]/page.tsx`, `export/route.ts`, `src/components/ApplicantFilters.tsx`. Test: `tests/applicants.test.ts`.

**Interfaces:**
- Produces: `listApplicants(f)` with `type?: Kind` and `answer?: 'none' | Answer`; `Applicant` gains `request_id`, `kind`, `clicked_at`, `answer`, `stuck_note`, and `stage` may be null; `opportunityCounts(): Promise<{ id: string; title: string; clicked: number; submitted: number; stuck: number }[]>`; `followUpMessage(name: string, title: string): string`.

- [ ] **Step 1: Write the failing tests**

```ts
it('shows one row each for: clicked only, asked only, both')            // 3 people, 3 rows
it('filters by type and answer; "none" means clicked with no answer')
it('puts stuck people first, then newest')
it('counts clicked, submitted and stuck per opportunity')
it('setting the stage to Submitted, Won or Not selected clears Stuck')
it('works for someone added by hand with no type, consent or number')
it('CSV has Type, Opened on, Answer and Stuck on, and keeps the formula guard')
it('has the ready message', () => expect(followUpMessage('Ada Obi', 'Open Grant'))
  .toBe('Hello Ada, this is Collective Labs. How did your application go for "Open Grant"?'))
```

- [ ] **Step 2:** Run it. Expected: FAIL, clicked-only people are missing.
- [ ] **Step 3: Implement** with a full join of `help_requests` and `apply_clicks` on person and opportunity. A row's `id` is the request id, or the click id when there is no request; `getApplicant(id)` accepts either, so existing links keep working.
- [ ] **Step 4: Build the screen** (frontend-design, impeccable). `.tablewrap` with Person, Type, Opportunity, Opened, Answer, Help stage and a WhatsApp button (left out without a number); it already turns into cards below 1280px. Answer filters as chips with counts; Type, Stage, Opportunity and Help as selects. Stuck uses `.pill-urgent`. Two views on the page: "People" and "By opportunity" (the counts, each linking to its people). The record page hides the tracking form for people who have not asked for help.
- [ ] **Step 5:** Run `npm test`, check both widths. Commit: `Applicants shows everyone who opened an application`.

### Task 8: Docs and final check

**Files:** Modify `README.md`, `PRODUCT.md`, `src/components/Footer.tsx`, and any copy still saying applying needs no account (`grep -rin "never needs\|no account" src`).

- [ ] **Step 1:** README: remove the status note; add `/account/welcome`, `/account/notifications`, the import "For" column, `npm test`, `npm run test:app`, and "Run `npm run db:setup` before deploying this version." Footer links to 44px, "Student sign in" becomes "Sign in".
- [ ] **Step 2:** superpowers:verification-before-completion. Run `npm test`, `npx tsc --noEmit` and `DATABASE_URL= npm run build`; all must pass.
- [ ] **Step 3:** Walk through `npm run test:app` in Edge at 390px and 1440px: signed out, Apply, sign up, question, same listing, Apply twice, follow-up, Stuck, admin list, CSV; then a student session on every `/admin` page. Decode the QR code from a drawn flier and check that it is the listing page. Check demo mode. Record sideways scroll and any target under 44px for each screen.
- [ ] **Step 4:** Commit: `Docs for sign-up and apply tracking`. Report results. Do not push, and do not touch the live database.
