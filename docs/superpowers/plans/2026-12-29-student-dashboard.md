# Student Dashboard Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Signed-in students get their own dashboard in the exec frame, with an Opportunities page where they browse and track, while visitors keep the public site unchanged.

**Architecture:** The exec frame (`AdminFrame`, `SideLink`, top bar search) takes a few props and is shared. A server component, `StudentShell`, draws it around `/account/(panel)/*` and around `/o/[id]` when a student is signed in. What Home shows and each status label come from one pure module, `src/lib/track.ts`, built test-first.

**Tech Stack:** Next.js 15 App Router, React 19, Tailwind 3, TypeScript, Neon Postgres, vitest with an in-memory Postgres.

**Spec:** [docs/superpowers/specs/2026-12-29-student-dashboard-design.md](../specs/2026-12-29-student-dashboard-design.md)

## Global Constraints

- Reuse tokens and classes from `tailwind.config.ts` and `src/app/globals.css`. No new fonts, colours, gradients or UI library.
- Mostly white panels on the light grey page, hairline borders, crimson accent, very little navy and gold.
- 390px and desktop: no sideways scroll, 44px touch targets.
- No database changes. `db/schema.sql` is not touched.
- Visitors' pages look and behave as they do now.
- Test database only (`npm test`, `npm run test:app`). Never run `npm run db:setup` or `npm run dev`. Build with `DATABASE_URL= NEXT_PUBLIC_SITE_URL=http://localhost:3100 npm run build`.
- Local commits only, no push. Messages end with `Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>`.
- Before any UI edit: read impeccable's `reference/craft-floor.md` once, and follow frontend-design.

## Review Focus

1. A listing an exec has taken back to draft: it never leads Home and is never in search. (Task 1 tests)
2. A student who has not answered startup or developer: Home still works, with no picks, and the question strip shows on every dashboard page. (Task 1 test, Task 6 browser)
3. A session that ends while the dashboard is open: the next page shows the public top bar and sign-in, and signing in returns to the page asked for. (Task 6 browser)
4. Odd addresses (`?view=xyz`, `?view=mine&view=x`, `?q=a&q=b`): a normal page, no error. (Task 1 tests)
5. Tablet widths (768 to 1023px), where the sidebar leaves a listing about 530px: nothing cramped or cut off. (Task 5, Task 6 browser)

## Files

| File | Responsibility |
|---|---|
| `src/lib/track.ts` (new) | Status labels, what Home shows, search items, addresses |
| `src/components/TopSearch.tsx` (new) | The search box and "/" shortcut, moved out of `AdminTopBar` |
| `src/components/StudentTopBar.tsx` (new) | Student top bar: logo on phones, search, bell, profile menu |
| `src/components/StudentShell.tsx` (new) | Server component: the frame, strip, top bar and phone tabs |
| `src/components/ApplicationList.tsx` (new) | The My applications list, moved out of `account/page.tsx` |
| `src/app/account/(panel)/` (new group) | `layout.tsx`, `page.tsx` (Home), `opportunities/`, `settings/`, `notifications/` (moved) |
| `src/app/o/[id]/layout.tsx` (new) | Puts the shell around a listing for signed-in students |
| `tests/dashboard.test.ts` (new) | Tests for `track.ts` |

---

### Task 1: What the dashboard shows (`src/lib/track.ts`)

**Files:** Create `src/lib/track.ts`, `tests/dashboard.test.ts`. Modify `src/app/account/page.tsx` (use `trackLabel` in place of its `STAGE` table).

**Interfaces — Produces:**
```ts
export type TrackLabel = { label: string; tone: '' | 'pill-soon' | 'pill-ok' | 'pill-closed' }
export type Lead = { kind: 'application'; row: MyApplication } | { kind: 'pick'; o: PublicOpportunity }
export type SearchEntry = { id: string; title: string; organiser: string; type: string }
export function trackLabel(r: Pick<MyApplication, 'stage' | 'answer'>): TrackLabel
export function labelsFor(rows: MyApplication[]): Record<string, TrackLabel>   // by opportunity_id
export function homeFor(rows: MyApplication[], list: PublicOpportunity[], kind: Kind | null): { lead: Lead | null; questions: MyApplication[]; picks: PublicOpportunity[] }
export function searchEntries(list: PublicOpportunity[]): SearchEntry[]         // open listings only
export function boardPath(q: string, type: string): string                      // '/account/opportunities', plus ?q= and ?type= when set and not 'All'
export function viewOf(v?: string | string[]): 'browse' | 'mine'                 // the first value; anything but 'mine' is 'browse'
```
`MyApplication` is imported with `import type`, so the module stays free of server code. `homeFor` uses `picksFor` and `isClosed`.

- [ ] **Step 1: Write the failing tests**

```ts
const HOUR = 1 / 24
const row = (id: string, days: number, over = {}): any => ({ opportunity_id: id, title: id, organiser: null, deadline: inDays(days), opp_status: 'published',
  external_url: 'https://forms.gle/x', request_id: null, stage: null, help: [], asked_at: null, clicked_at: inDays(-HOUR), answer: null, ...over })
const opp = (id: string, days: number, over = {}): any => ({ id, title: id, organiser: '', type: 'Grant', audience: 'startup', deadline: inDays(days), status: 'published', ...over })
const leadId = (h: any) => h.lead && (h.lead.kind === 'pick' ? h.lead.o.id : h.lead.row.opportunity_id)

describe('status labels', () => {
  it.each([
    [null, null, 'Opened', ''], [null, 'stuck', 'Opened', ''], [null, 'submitted', 'Submitted', 'pill-ok'], [null, 'didnt_apply', "Didn't apply", 'pill-closed'],
    ['New', null, 'Sent to Collective Labs', 'pill-soon'], ['Helping', 'stuck', 'Collective Labs is helping', 'pill-ok'],
    ['Submitted', 'submitted', 'Submitted', 'pill-ok'], ['Won', 'submitted', 'Won', 'pill-ok'], ['Not selected', 'submitted', 'Not selected', 'pill-closed'],
  ])('stage %j, answer %j reads %s', (stage, answer, label, tone) => expect(trackLabel({ stage, answer } as any)).toEqual({ label, tone }))
})

describe('the next deadline on Home', () => {
  it('is the soonest open one they have not finished', () => {
    const rows = [row('later', 9), row('soon', 2), row('done', 1, { answer: 'submitted' }), row('skipped', 1, { answer: 'didnt_apply' }), row('won', 1, { stage: 'Won' })]
    expect(leadId(homeFor(rows, [], 'startup'))).toBe('soon')
  })
  it('includes one they are stuck on or only asked for help with', () => {
    expect(leadId(homeFor([row('a', 5), row('stuck', 3, { answer: 'stuck', stage: 'Helping' })], [], null))).toBe('stuck')
    expect(leadId(homeFor([row('asked', 3, { clicked_at: null, stage: 'New' })], [], null))).toBe('asked')
  })
  it.each([['closed', { opp_status: 'closed' }], ['draft', { opp_status: 'draft' }], ['past', { deadline: inDays(-1) }]])('is never a %s listing', (_, over) =>
    expect(homeFor([row('x', 3, over)], [], null).lead).toBeNull())
  it('falls back to their next pick, which is then not repeated below', () => {
    const h = homeFor([], [opp('p1', 1), opp('p2', 2), opp('p3', 3), opp('p4', 4), opp('p5', 5)], 'startup')
    expect([leadId(h), h.picks.map((o) => o.id)]).toEqual(['p1', ['p2', 'p3', 'p4']])
  })
  it('is empty, without failing, for someone who has not said startup or developer', () =>
    expect(homeFor([], [opp('p1', 1)], null)).toEqual({ lead: null, questions: [], picks: [] }))
})

describe('questions and picks on Home', () => {
  const ago = (h: number) => ({ clicked_at: inDays(-h * HOUR) })
  it('asks after three days, also once the listing has closed', () => {
    const rows = [row('early', 5, ago(71)), row('due', 5, ago(73)), row('shut', -1, ago(100))]
    expect(homeFor(rows, [], null).questions.map((r) => r.opportunity_id)).toEqual(['due', 'shut'])
  })
  it('does not ask again once anyone has settled it, or for a draft', () => {
    const rows = [row('a', 5, { ...ago(99), answer: 'stuck' }), row('b', 5, { ...ago(99), stage: 'Won' }), row('c', 5, { ...ago(99), opp_status: 'draft' }), row('d', 5, { clicked_at: null, stage: 'New' })]
    expect(homeFor(rows, [], null).questions).toEqual([])
  })
  it('leaves out picks they already track', () =>
    expect(homeFor([row('p1', 1)], [opp('p1', 1), opp('p2', 2)], 'startup').picks.map((o) => o.id)).toEqual(['p2']))
})

it('search holds open listings only, and never the outside link', () => {
  const found = searchEntries([opp('open', 2, { external_url: 'https://forms.gle/x' }), opp('closed', 2, { status: 'closed' }), opp('past', -1), opp('draft', 2, { status: 'draft' })])
  expect(found).toEqual([{ id: 'open', title: 'open', organiser: '', type: 'Grant' }])
})
it.each([['', 'All', ''], ['ai & data', 'All', '?q=ai+%26+data'], ['', 'Grant', '?type=Grant'], ['x', 'Grant', '?q=x&type=Grant']])('board address for %j, %j', (q, t, want) =>
  expect(boardPath(q, t)).toBe('/account/opportunities' + want))
it.each([[undefined, 'browse'], ['mine', 'mine'], ['xyz', 'browse'], [['mine', 'x'], 'mine'], [['x', 'mine'], 'browse']])('view %j is %s', (v, want) => expect(viewOf(v as any)).toBe(want))
```
Also one test on the database: open a listing as a student, take it back to draft with SQL, and check `homeFor(await myApplications(me.id), await publicList(), 'startup').lead` is `null`.

- [ ] **Step 2:** Run `npm test -- tests/dashboard.test.ts`. Expected: FAIL, `track` not found.
- [ ] **Step 3:** Implement `src/lib/track.ts` and use `trackLabel` in `account/page.tsx`.
- [ ] **Step 4:** Run `npm test` and `npx tsc --noEmit --incremental false`. Expected: all pass, 191 existing tests included.
- [ ] **Step 5:** Commit "Work out what a student's dashboard shows".

---

### Task 2: The shared frame, Account and Notifications

**Files:**
- Create `TopSearch.tsx`, `StudentTopBar.tsx`, `StudentShell.tsx`, `src/app/account/(panel)/layout.tsx`, `(panel)/settings/page.tsx`
- Move `account/page.tsx` and `account/notifications/page.tsx` into `(panel)/` with `git mv`
- Modify `AdminFrame.tsx`, `SideLink.tsx`, `AdminTopBar.tsx`, `AccountMenu.tsx`, `WelcomeStrip.tsx`, `NavBar.tsx`, `MobileMenu.tsx`, `Footer.tsx`, `PickedForYou.tsx`, `src/app/layout.tsx`, `globals.css`

**Interfaces**
- Consumes: `searchEntries` (Task 1), `currentStudent`, `isReady`, `freshCount`, `publicList`.
- Produces:
```ts
StudentShell({ children }): Promise<JSX.Element>  // the frame when a student is signed in, otherwise just the children
AdminFrame({ home = '/admin', label = 'Admin', ... })
SideLink({ also?: string, ... })                   // also active when the address starts with `also`; new icons 'home' and 'user'
Search({ items, hrefFor, ... }), useTopSearch()    // hrefFor: (id: string) => string; an item's state pill shows only when it has one
AccountMenu({ email, demo, student = false })
```

- [ ] **Step 1:** Move `Search`, `SearchGlyph`, `SearchItem` (with `state` now optional) and the "/" shortcut into `TopSearch.tsx`. `AdminTopBar` passes ``(id) => `/admin/opportunities/${id}/edit` ``. Exec behaviour does not change.
- [ ] **Step 2:** Add the props above. The sidebar id becomes `sidebar`. With `student`, the profile menu offers Account (`/account/settings`), View public site (`/`) and Sign out (`studentSignOutAction`).
- [ ] **Step 3:** `StudentShell`: when `currentStudent()` is null, return the children alone. Otherwise render `AdminFrame` (home `/account`, label "Dashboard", cookie `clbg_side`) inside `<div className="student-frame">`, with `WelcomeStrip` when not `isReady`, then `StudentTopBar`, then the children, then a three-tab phone bar using `.tabbar`: Home (`/account`, exact), Opportunities (`/account/opportunities`, `also="/o/"`), Account (`/account/settings`).
- [ ] **Step 4:** Public pieces step aside while the frame is on the page. This follows what is really on screen, so signing in or out never shows two top bars. Wrap `Header` and `Footer` in the root layout with `<div className="site-chrome">`:
```css
.site-chrome { display: contents; }
body:has(.student-frame) .site-chrome { display: none; }
@media (max-width: 767.98px) { body:has(.apply-bar) .student-frame .tabbar { display: none; } }
```
- [ ] **Step 5:** `(panel)/layout.tsx` renders `StudentShell` around `<main className="wrap min-h-[calc(100dvh-69px)] py-6 md:py-8">`. For a signed-out visitor it renders the children alone, and each page sends them to sign in with its own address as `next`. Demo mode keeps the current `NeedsDb` notes.
- [ ] **Step 6:** `settings/page.tsx`: `PageBand` "Account" and one white panel with today's details, `KindSetting`, `SignOutButton` and `DeleteAccount`. Notifications uses `PageBand` and a white panel in place of its own `<main>` and card.
- [ ] **Step 7:** Links. `PickedForYou` "Change this" goes to `/account/settings`. `NavBar`, `MobileMenu` and the signed-in `Footer` link say "My dashboard" and go to `/account`. `WelcomeStrip` hides only on `/account/welcome`, `/sign-in`, `/sign-up`, `/reset/*` and `/deleted`.
- [ ] **Step 8:** Run `npm test`, `npx tsc --noEmit --incremental false` and the build. Expected: all pass. With `npm run test:app`, look at Account and Notifications as a student, and Deadlines as an exec, at 390px and 1440px. Expected: one top bar each, 0px sideways overflow, exec screens unchanged.
- [ ] **Step 9:** Commit "Student dashboard frame, Account and Notifications".

---

### Task 3: Their own Opportunities page

**Files:**
- Create `ApplicationList.tsx`, `src/app/account/(panel)/opportunities/page.tsx`
- Modify `BoardClient.tsx`, `src/app/opportunities/page.tsx`, `HelpForm.tsx`, `o/[id]/help/page.tsx`, `account/actions.ts`, `admin/(panel)/applicants/actions.ts`

**Interfaces**
- Consumes: `labelsFor`, `boardPath`, `viewOf`, `trackLabel`, `StudentShell`.
- Produces: `BoardClient({ ..., mine?: Record<string, TrackLabel>, inPanel?: boolean })`, `ApplicationList({ rows, ready })`.

- [ ] **Step 1:** `BoardClient` returns its contents only. The public page wraps them in the same `<main className="wrap mt-4 md:mt-6"><div className="card …">` as now, so its markup does not change. With `inPanel` its title is an `h2`. A row with an entry in `mine` shows that pill beside the deadline line.
- [ ] **Step 2:** Move the list, its empty state and the `?sent=1` notice into `ApplicationList`. Its not-ready Apply address becomes `/account/welcome?next=` plus the encoded `/account/opportunities?view=mine`.
- [ ] **Step 3:** The page: `PageBand` "Opportunities", then `<nav aria-label="Opportunities">` with two `.chip` links, Browse and My applications (with its count), the current one `chip-on` with `aria-current="page"`. Under it, the view inside a white card. Signed out: `/account/sign-in?next=` plus the encoded address, view included.
- [ ] **Step 4:** `/opportunities`: when a student is signed in, `redirect(boardPath(q, type))`, outside the `catch` so the redirect is not swallowed.
- [ ] **Step 5:** `HelpForm` goes to `/account/opportunities?view=mine&sent=1`, and "See My applications" to `/account/opportunities?view=mine`. Every `revalidatePath('/account')` becomes `revalidatePath('/account', 'layout')`.
- [ ] **Step 6:** Run `npm test`, the type check and the build. Expected: all pass. In the browser: signed out, `/opportunities?type=Grant` is the public board; signed in, it lands on `/account/opportunities?type=Grant` with Grant selected. Open one listing: its row shows "Opened" and it is in My applications.
- [ ] **Step 7:** Commit "Students browse and track on their own Opportunities page".

---

### Task 4: Home

**Files:** Rewrite `src/app/account/(panel)/page.tsx`.

**Interfaces — Consumes:** `homeFor`, `ApplyButton`, `HowDidItGo`, `PickedForYou`, `OppLine`, `PageBand`.

- [ ] **Step 1:** Title "Hello, " plus the first word of their name.
- [ ] **Step 2:** The lead uses the same tint block as the exec Deadlines page: the big crimson number, "days left for" and the title ("Today" and "is the last day for" under one day). Applications get "Open the application again" (or "Apply now" when they only asked for help) if there is a saved link. Picks get "See details". With no lead: "Nothing is due right now." and Browse opportunities.
- [ ] **Step 3:** "How did it go?" as a white panel, one ruled row per question with `HowDidItGo`. Stuck is offered only while the listing is open. "Picked for you" as a white panel of `OppLine` rows with a See details button. Each is left out when empty.
- [ ] **Step 4:** Run `npm test`, the type check and the build. Expected: all pass. In the browser, check four people: brand new, one application open, one question due, and not yet answered startup or developer.
- [ ] **Step 5:** Commit "Student home: next deadline, questions and picks".

---

### Task 5: Listings inside the dashboard

**Files:** Create `src/app/o/[id]/layout.tsx`. Modify `src/app/o/[id]/page.tsx`.

- [ ] **Step 1:** The layout returns `<StudentShell>{children}</StudentShell>`. The page keeps its own `<main>`, address and page data. The outside link is still never sent to signed-out visitors.
- [ ] **Step 2:** For a signed-in student, "All opportunities" and "Browse open opportunities" go to `/account/opportunities`. The two columns start at `lg` instead of `md`, and between 768 and 1023px the apply panel comes first.
- [ ] **Step 3:** Run `npm test`, the type check and the build. Expected: all pass. In the browser at 390, 768 and 1440px: open listing (Apply bar, no tabs), closed listing (tabs), help page. Signed out: compare with a screenshot from before this task. Expected: no difference.
- [ ] **Step 4:** Commit "Listings open inside the dashboard for signed-in students".

---

### Task 6: Docs and full check

**Files:** Modify `PRODUCT.md`, `README.md`.

- [ ] **Step 1:** PRODUCT.md, under Capabilities: a "Student dashboard" line with Home, Opportunities (Browse and My applications), Account and Notifications. README, Pages: `/account` Home, `/account/opportunities`, `/account/settings`, `/account/notifications`; note that `/opportunities` sends signed-in students to their own page.
- [ ] **Step 2:** Run `npm test`, `npx tsc --noEmit --incremental false` and the build. Expected: exit 0 each.
- [ ] **Step 3:** Browser script on the test site at 390, 768 and 1440px over every dashboard page. Expected: 0px sideways overflow, nothing tappable under 44px on a phone, one `<main>`, one `h1` and one visible top bar per page, no console errors beyond the older redraw (React #418) already reported.
- [ ] **Step 4:** Repeat the owner's six cases: sign-up from Apply now returns to the same listing; unsafe `next` values stay on our site; closed and draft listings record nothing; two taps keep one record; a student is refused on every admin page; WhatsApp messages, fliers and QR codes open the listing page.
- [ ] **Step 5:** Review Focus 2 and 3: a student who has not answered the question, and a session that ends while the dashboard is open.
- [ ] **Step 6:** Commit "Docs for the student dashboard".
