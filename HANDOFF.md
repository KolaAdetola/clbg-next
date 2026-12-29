# Handoff: Collective Lab Opportunities redesign (23 Dec 2026)

## Done (in this folder, not yet committed or pushed)
- Home page: "Find it before it closes" opening, listings as ruled rows, scroll-dot timeline, checklist, share box, FAQ.
  `src/app/(board)/page.tsx`, `loading.tsx`, `src/components/BoardClient.tsx`, `Landing.tsx`
- Admin Deadlines and Opportunities: `src/app/admin/(panel)/`, `PageBand.tsx`, `OppLine.tsx`, `DeadlineTimeline.tsx`, `CountUp.tsx`
- Flier and flier page: `src/lib/flier.ts`, `FlierStudio.tsx`, `FlierCanvas.tsx`
- Post/edit form with live flier preview: `OppForm.tsx`
- `src/lib/util.ts`: strips utm_/fbclid/gclid from apply links; reminders count whole days.

Previous versions of replaced files: `../_backup-before-redesign/`

## Tested
`npm run build` passed. Demo mode only: home page, post and save, flier download, phone widths.
Not tested: Neon database, share button on a real phone.

## Left to do
1. Check locally: stop the dev server, delete `.next`, `npm run dev`.
2. Commit `src` and push; confirm Vercel redeploys clbg-next.vercel.app.
3. Optional: redesign the opportunity page `/o/[id]`.
4. Optional: WhatsApp caption still says "What winning is worth"; the flier says "What you get".
5. Unused after the redesign: `HeroArt.tsx`, `HowItWorks.tsx`, `OppCard.tsx`.

## Design
Navy #0B132B, crimson #8B1E3F, gold #C6A15B. Manrope headings, Inter body.
Ruled lines over card grids, large deadline numbers, restrained motion with reduced-motion support. Never invent claims or stats.
