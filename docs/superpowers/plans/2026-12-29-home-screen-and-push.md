# Home Screen App and Phone Notifications Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Students can add the site to their home screen and get phone notifications for new opportunities, deadlines that are near and "How did it go?".

**Architecture:** The bell stays the only place that decides what is due. Each bell item gets a `pushed_at` time. Sending means claiming unread items that have none, in one SQL statement, then sending what was claimed. So the phone never shows something the bell does not, and nothing can be claimed twice. Publishing claims new-opportunity items for the listings just published, after the response has gone out. A daily Vercel cron job claims follow-ups and deadlines.

**Tech Stack:** Next.js 15.5 App Router, React 19, Tailwind 3, TypeScript, Neon Postgres, `web-push` 4, Vercel Cron, vitest with an in-memory Postgres.

**Spec:** [docs/superpowers/specs/2026-12-28-signup-apply-tracking-design.md](../specs/2026-12-28-signup-apply-tracking-design.md), section "Home screen app and phone notifications", build order step 2.

## Global Constraints

- Reuse tokens and classes from `tailwind.config.ts` and `src/app/globals.css`. Mostly white, subtle, crimson accent, Manrope and Inter. No new colours, fonts or UI library.
- 390px and desktop: no sideways scroll, 44px touch targets.
- Permission is asked only when someone taps "Turn on notifications".
- The service worker never caches signed-in or admin pages.
- Test database only (`npm test`, `npm run test:app`). Never run `npm run db:setup`, `npm run admin:create` or `npm run dev`. Tests never reach a real push service.
- Never print, copy or commit values from `.env.local`.
- Local commits on `phone-notifications`, no push. Messages end with `Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>`.
- Before any UI edit: read impeccable's `reference/craft-floor.md` once, and follow frontend-design.

## What people will see

```
After the startup or developer question     iPhone, in the browser
┌──────────────────────────────────┐       ┌──────────────────────────────────┐
│ Get told when it matters         │       │ Get told when it matters         │
│ New opportunities for startups,  │       │ On iPhone, add this site to your │
│ and deadlines you might miss.    │       │ home screen first.               │
│ [ Turn on notifications ]        │       │ 1  Tap Share                     │
│   Not now                        │       │ 2  Tap Add to Home Screen        │
└──────────────────────────────────┘       │ 3  Open it there and sign in     │
                                           │ [ Continue ]                     │
                                           └──────────────────────────────────┘
```

| Message | When | Title | Text | Opens |
|---|---|---|---|---|
| New | Published | The listing's title | A new opportunity for startups. Closes Friday 12 January. | The listing |
| Several new | Published together | 4 new opportunities for startups | [Title], [title] and 2 more. | Their Opportunities page |
| Deadline | Daily job | [Title] closes tomorrow | You opened this application and have not marked it as submitted. | The listing |
| Follow-up | Daily job | How did it go? | You opened [title] on Monday 5 January. | Notifications |
| Several due | Daily job | 3 applications need a look | [Title] closes tomorrow. How did [title] go? And 1 more. | Notifications |

## Decisions the spec leaves open

1. **Publishing several at once does not exist yet.** Imports are saved as drafts and published one by one. Task 3 adds "Publish drafts" to the admin Opportunities page: a list with ticks, one button, one message per person.
2. **One daily message per person.** Several due items are combined, counted by application. When one application has both, the deadline message is used.
3. **At most once.** A send that fails is logged and not retried. The bell still shows the item.
4. **Only what comes after turning on.** Older bell items are never sent to a phone.
5. **No offline copy.** The service worker has no fetch handler and no cache, so there is nothing signed-in to leak. It is registered only on the tap.
6. **Editing who a listing is for** adds it to the bell for the other type, as today, and sends nothing.
7. **Icons use the 80 by 80 logo, enlarged.** Clean at home-screen size, soft at 512. A larger `public/logo.png` and one command fixes it.

## Review Focus

1. Someone turns notifications on with old unread items in the bell: none of those reach the phone. (Task 2 tests)
2. A shared phone: B signs in where A's session ran out. A's messages stop there. (Task 1 tests)
3. A deadline passes, or a listing is closed or drafted, between the bell item and the daily job: no message. (Task 2 tests)
4. Keys missing or wrong, or the push service down: publishing, pages and sign-up all still work. (Task 3 tests, Task 6 browser)
5. Permission already blocked, or a browser with no push support: a clear sentence, never a dead button. (Task 6 browser)

## Files

| File | Responsibility |
|---|---|
| `db/schema.sql` | `push_subscriptions` table, `notifications.pushed_at` |
| `src/lib/notifications.ts` | Bell rules for one person or everyone, and claiming |
| `src/lib/push-text.ts` (new) | Pure: claimed items to one message |
| `src/lib/push.ts` (new) | Devices, sending, `announce`, `sendDue` |
| `src/lib/db.ts`, `src/app/actions.ts` | Which listings were published for the first time |
| `src/lib/auth.ts`, `src/app/account/actions.ts` | Device follows sign-in and sign-out |
| `src/app/api/daily/route.ts`, `vercel.json` (new) | The daily job |
| `src/app/manifest.ts`, `src/app/apple-icon.png`, `public/icons/*`, `public/sw.js`, `scripts/make-icons.mjs` (new) | Home screen app |
| `src/components/NotifyCard.tsx`, `src/app/account/notify/page.tsx` (new) | Turning on and off, iPhone steps |
| `src/components/PublishDrafts.tsx` (new) | Publish several drafts |
| `scripts/push-keys.mjs` (new) | Prints the three secrets to add |
| `tests/push.test.ts`, `tests/publish.test.ts`, `tests/daily.test.ts`, `tests/app.test.ts` (new) | Tests |

---

### Task 1: Devices

**Files:** Modify `db/schema.sql`, `src/lib/auth.ts`, `src/app/account/actions.ts`, `tests/support/setup.ts`. Create `src/lib/push.ts`. Test `tests/push.test.ts`.

**Interfaces, produces:**
- Table `push_subscriptions (id uuid pk, student_id uuid references students on delete cascade, endpoint text unique, p256dh text, auth text, created_at timestamptz default now())`, index on `student_id`. Column `notifications.pushed_at timestamptz`. Both added with `if not exists`.
- `type DeviceInput = { endpoint: string; keys: { p256dh: string; auth: string } }`
- `pushKey(): string | null`: `VAPID_PUBLIC_KEY` when both keys and the database are there.
- `saveDevice(studentId: string, d: DeviceInput): Promise<string | null>`: row id, or null when the input is not acceptable.
- `forgetDevice(id: string): Promise<void>`, `deviceIsOn(studentId: string): Promise<boolean>`
- `turnOnAction(d: DeviceInput): Promise<Result>`, `turnOffAction(): Promise<Result>`
- Cookie `clbg_push`: the row id, httpOnly, 400 days. It lets the server stop this device on sign-out without help from the page.

- [ ] **Step 1:** In `setup.ts`, set test keys and mock `web-push` so `sendNotification` records calls in `__world.sent` and can be told to reject with a status code. The real module must never be reached.
- [ ] **Step 2: Failing tests**
  - `turning on saves one row, also when tapped twice`
  - `refuses an address that is not a push service`: `http://`, `https://evil.test/x` and `https://fcm.googleapis.com.evil.test/x` give `ok: false` and no row. Hosts allowed: `googleapis.com`, `google.com`, `push.services.mozilla.com`, `push.apple.com`, `notify.windows.com`, and names ending in a dot and one of these.
  - `refuses someone who is signed out`
  - `signing out removes this device and leaves the person's other device`
  - `B signing in on a device that belongs to A removes it`; `A signing in again keeps it`
  - `turning on as B moves the device to B and dates it now`
  - `deleting the account removes its devices`
  - `turning off removes the row`
  - `running the schema again keeps devices`
- [ ] **Step 3:** `npm test -- tests/push.test.ts`. Expected: fails, because the functions and table do not exist.
- [ ] **Step 4:** Implement. `signOutStudent` and `startStudentSession` handle the cookie, so every way of signing in or out is covered. A database error there is caught: it must not block signing in or out. `turnOnAction` is limited to 20 an hour per person.
- [ ] **Step 5:** `npm test`. Expected: all pass. Commit.

### Task 2: What is due, and sending it

**Files:** Modify `src/lib/notifications.ts`, `src/lib/push.ts`. Create `src/lib/push-text.ts`. Test `tests/push.test.ts`.

**Interfaces, produces:**
- `syncNotifications(studentId: string | null): Promise<void>`: null means everyone. Same three statements as today. The deadline statement also clears `pushed_at` when it clears `read_at`.
- `type Due = { id; student_id; kind; opportunity_id; title; deadline; clicked_at; student_kind }`
- `claimDue(kinds: NotificationKind[], opportunityIds: string[] | null): Promise<Due[]>`: one `update ... set pushed_at = now() where pushed_at is null ... returning`. It uses the same "still counts as unread" SQL text as `unreadCount`, held in one constant. It also needs a device turned on before the item was due and, for deadlines and new listings, a listing that is still open.
- `messageFor(items: Due[], now?: Date): { title: string; body: string; url: string; tag: string; ttl: number }`. `ttl` is 2 days or the time left to the deadline, whichever is shorter.
- `type Sent = { people: number; sent: number; failed: number; removed: number }`
- `sendAll(items: Due[]): Promise<Sent>`: one message per person to each of their devices turned on before the items were due, 20 at a time, 10 second timeout. Status 404 or 410 deletes the device. It never throws.

- [ ] **Step 1: Failing tests**
  - `the phone gets exactly the unread bell items`: a table of cases (due, answered, read, submitted through a help request, drafted since, closed since, deadline passed since). The claimed set equals the unread bell items that are still open.
  - `nothing from before the device was turned on is sent`
  - `claiming twice returns nothing the second time`
  - `a deadline moved later is sent again when it is near`
  - `someone with no device is left out, and their bell still has the item`
  - `messageFor`: each row of the message table, "today", "tomorrow" and weekday in Lagos time, singular and plural, one application with both a deadline and a question, a 200-character title
  - `410 and 404 remove that device; 500 and a timeout keep it`
  - `one failing device does not stop the others`
- [ ] **Step 2:** Run. Expected: fails.
- [ ] **Step 3:** Implement. The VAPID subject is `NEXT_PUBLIC_SITE_URL` when it starts with `https://`. Otherwise use `https://example.com`, which only the local test site needs.
- [ ] **Step 4:** `npm test`. Expected: all pass, including every existing bell test unchanged. Commit.

### Task 3: Publishing

**Files:** Modify `src/lib/db.ts`, `src/app/actions.ts`, `src/lib/push.ts`, `src/app/admin/(panel)/opportunities/page.tsx`, `scripts/test-app.mjs` (three drafts). Create `src/components/PublishDrafts.tsx`. Test `tests/publish.test.ts`.

**Interfaces, produces:**
- `saveOpportunity(o): Promise<string | null>` and `setStatus(id, status): Promise<string | null>`: the listing's id when this call published it for the first time, else null. Decided inside the statement from the old `published_at`, read `for update`, so a double tap gives one id.
- `publishDrafts(ids: string[]): Promise<{ published: number; first: string[] }>`: only drafts with a future deadline.
- `publishDraftsAction(ids: string[]): Promise<{ ok: boolean; n?: number; error?: string }>`
- `announce(ids: string[]): Promise<Sent>`: sync, claim `new_opportunity` for these ids, send.
- Actions call `after(() => announce(ids))` from `next/server`, with errors logged and swallowed.

- [ ] **Step 1: Failing tests** (`after` is mocked to collect callbacks, which the test then runs)
  - `publishing sends once, only to the matching type`: a startup listing reaches the startup, not the developer; a Both listing reaches both
  - `from the menu, the edit form and a new listing saved as Open` each send
  - `editing, closing and reopening, and moving to draft and back send nothing`
  - `changing who it is for sends nothing and adds it to the bell`
  - `publishing 4 drafts sends one message naming how many fit that person`: 2 startup and 2 developer listings give "2 new opportunities for startups"
  - `importing sends nothing`
  - `a send that fails or throws leaves the listing published and the action ok`
  - `with no keys, publishing works and nothing is claimed`
  - `publishDraftsAction refuses a student and a signed-out visitor, and skips past drafts`
- [ ] **Step 2:** Run. Expected: fails. **Step 3:** Implement the logic. **Step 4:** `npm test`. Expected: all pass.
- [ ] **Step 5:** `PublishDrafts`: a ghost button "Publish drafts" beside "Import file", shown when there are 2 or more drafts with a future deadline. It opens a panel with one ticked row per draft (title, For, deadline), then "Publish 4" and "Cancel". Check at 390px and desktop. Commit.

### Task 4: The daily job

**Files:** Create `src/app/api/daily/route.ts`, `vercel.json`. Modify `src/lib/push.ts`. Test `tests/daily.test.ts`.

**Interfaces, produces:** `sendDue(): Promise<Sent>`: sync everyone, claim `follow_up` and `deadline`, send. `GET /api/daily` returns `Sent` as JSON. Schedule `0 8 * * *` is 9am in Lagos. On Vercel's free plan it runs some time between 9:00 and 9:59.

- [ ] **Step 1: Failing tests**
  - `401 without the header, with a wrong secret, and when CRON_SECRET is not set`; nothing is claimed
  - `sends follow-ups after 3 days and deadlines within 2 days`
  - `running it twice, or twice at once, sends nothing twice`
  - `someone with two due items gets one message`
  - `does not send new-opportunity items`
  - `with no keys it returns zeros and claims nothing`
- [ ] **Step 2:** Run. Expected: fails. **Step 3:** Implement, comparing the secret with `crypto.timingSafeEqual`, `maxDuration` 300. **Step 4:** `npm test`. Expected: all pass. Commit.

### Task 5: Home screen app

**Files:** Create `src/app/manifest.ts`, `public/sw.js`, `scripts/make-icons.mjs`, icons. Modify `src/app/layout.tsx`. Test `tests/app.test.ts`.

**Interfaces, produces:** `/manifest.webmanifest` with name "Collective Labs Opportunities", short name "Collective Labs", `id` and `scope` `/`, `start_url` `/account`, `display` `standalone`, white background and theme. Icons in `public/icons`: 192, 512 and 512 maskable on white, and a 96px one-colour badge. `src/app/apple-icon.png` at 180.

- [ ] **Step 1: Failing tests**, running `public/sw.js` in a sandbox with a fake `self`
  - `the service worker listens for push and notificationclick only`: no `fetch` listener, and `caches` is never touched
  - `a push shows its title, text, icon and tag; a broken payload still shows a plain message`, because iPhones withdraw permission after silent pushes
  - `a tap opens our own page only`: `https://evil.test`, `//evil.test` and `/admin` open `/account`
  - `every icon the manifest names exists at its stated size`
- [ ] **Step 2:** Run. Expected: fails. **Step 3:** Implement. **Step 4:** `npm test`. Expected: all pass. Commit.

### Task 6: Screens

**Files:** Create `src/components/NotifyCard.tsx`, `src/app/account/notify/page.tsx`. Modify `src/app/account/actions.ts`, `src/app/account/(panel)/page.tsx`, `src/app/account/(panel)/settings/page.tsx`.

**Interfaces, produces:** `NotifyCard({ publicKey, on, kind, place }: { publicKey: string; on: boolean; kind: Kind | null; place: 'step' | 'home' | 'account'; next?: string })`.

| State | Shows |
|---|---|
| Can ask | "Turn on notifications" |
| On | "On for this device" and, in Account, "Turn off" |
| Blocked | How to allow it in the browser's settings |
| iPhone or iPad, in a browser | Share, Add to Home Screen, open it there and sign in |
| Home-screen app on iOS before 16.4 | Needs iOS 16.4 or later |
| No push support | Account: one sentence. Elsewhere: nothing |

- **After sign-up:** the startup or developer question leads to `/account/notify?next=...`, once, then on to the page they came from. Without keys, or when already on, the step is skipped.
- **Home:** the card shows until it is on or dismissed on that device. iPhone users need this after opening the home-screen app.
- **Account:** always there, with "Turn off".
- [ ] **Step 1: Failing test** in `tests/welcome.test.ts`: `after the question, people pass the notifications step and still end at the listing they came from`; `without keys they go straight there`; an unsafe `next` ends at `/account`.
- [ ] **Step 2:** Build the screens with frontend-design and impeccable.
- [ ] **Step 3:** Browser checks at 390px and desktop for every state in the table: no sideways scroll, 44px targets, and no permission question before the tap.
- [ ] **Step 4:** One real message to a throwaway Edge profile on this computer, from `test:app`: turn on, publish as an exec, see it arrive, sign out, publish again, see nothing. It passes through Microsoft's push service with made-up content only.
- [ ] **Step 5:** `npm test`. Expected: all pass. Commit.

### Task 7: Docs and whole check

- [ ] **Step 1:** `npm run push:keys` prints `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` and `CRON_SECRET`, ready to paste. `scripts/test-app.mjs` makes throwaway keys each time it starts.
- [ ] **Step 2:** Update `.env.example`, `README.md` and `PRODUCT.md`: the variables, going live, what is stored per device and when it is removed.
- [ ] **Step 3:** `npm test`, type check and production build. Expected: exit 0 for each.
- [ ] **Step 4:** Run the user's six cases again in the browser, plus step 1's cases (same listing after sign-up, one record per person, student refused on admin pages).
- [ ] **Step 5:** One fresh reviewer for the whole branch, then one fix pass.

## Going live, in this order

1. Run `npm run db:setup` on the live database. It must print `Database ready.` **Do this before merging:** without it the Notifications page fails and no phone messages are sent.
2. Run `npm run push:keys` once. Keep the output private. Changing the VAPID keys later disconnects every phone.
3. In Vercel, for Production, add:

| Variable | Value |
|---|---|
| `VAPID_PUBLIC_KEY` | From step 2 |
| `VAPID_PRIVATE_KEY` | From step 2, secret |
| `CRON_SECRET` | From step 2, secret |
| `NEXT_PUBLIC_SITE_URL` | Already there, but must be the real `https://` address |

   Add the first three for Production only, so a preview build can never message real people.

4. Merge. Vercel deploys and starts the daily job.
5. Settle the web address before inviting people to install. Installs and permissions do not move to a new one.
6. Try it on one real iPhone and one Android phone. This computer cannot test an iPhone.
