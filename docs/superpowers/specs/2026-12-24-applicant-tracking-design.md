# Applicant tracking: design

Collective Labs Opportunities, 24 December 2026. Status: approved.

## Name
The organisation is **Collective Labs**, no longer "CLBG". Every visible use of "CLBG" or "Collective Labs Builders Group" in the app becomes "Collective Labs".

## Why
Collective Labs admins want to know who is applying, what ideas they have and what help they need, and then follow them up. Outside application forms send none of this back, so the app has to ask for it.

## Approaches considered

**Getting people into the list**

| Approach | Trade-off | Decision |
|---|---|---|
| Register before applying | Captures the most people, adds friction for everyone | No |
| Optional "Get help from Collective Labs" beside Apply | Only shows people who ask | **Chosen** |
| Execs add people by hand only | Least work, depends on memory | Used as a backup |

**Student sign-in**

| Approach | Trade-off | Decision |
|---|---|---|
| Google sign-in | No passwords to manage, needs a Google account | No |
| Email link | Needs an owned domain before anyone can sign in | No |
| Email and password | Familiar, needs password reset handling | **Chosen** |

## What students and startups get
- **Apply** goes straight to the organiser, with no account needed.
- **Get help from Collective Labs** asks them to sign up or sign in.
- Sign-up: name, email, WhatsApp number, password (at least 8 characters), consent to Collective Labs admins seeing their details and contacting them.
- Request: student or startup, team name, idea, help needed (idea feedback, pitch deck, finding teammates, the form itself, other).
- One request per person per opportunity.
- **My applications** page: their requests, stage, deadline, files. They can mark one as submitted, delete a file, or delete their account.

## What admins get
- **Applicants** in the sidebar, filtered by opportunity, stage and help needed.
- Each record: details, idea, files, stage, assigned exec, private notes. Students never see notes or the assigned exec.
- Stages: New, Helping, Submitted, Won, Not selected.
- WhatsApp message button, add a person by hand, CSV download.
- Reset a student's password (see below).

## Files
- Pitch decks and documents: PDF or PPTX, up to 4 MB, at most 3 per request.
- Stored in a private Vercel Blob store. Only the owner and admins can open them, checked on every download.
- Deleting a request or account deletes its files.

## Passwords and access
- Passwords stored only as bcrypt hashes. Repeated failed sign-ins are slowed down.
- **Student sessions must never open admin pages.** Today the admin check accepts any signed session cookie that carries an email, so sessions need a role, checked on every admin page, action and download.
- Forgotten password, before a domain exists: an admin confirms the person on their saved WhatsApp number and sends a one-time reset link that expires in 1 hour. After a domain is set up: reset by email.
- Without email, sign-up addresses are not verified.
- Sign-up, requests and uploads work only when the database is connected, because demo mode lets anyone into the admin area.

## Reminders
- A daily scheduled job emails people 7 days and 2 days before the deadline, unless marked submitted, won or not selected.
- Each reminder is sent once, with a way to turn reminders off.
- Needs an owned domain verified with the email service (Resend). The free plan allows 100 emails a day; unsent reminders must be logged, not silently dropped.

## Build order
1. **Accounts and tracking.** Sessions with roles, sign-up and sign-in, help request, My applications, Applicants page, manual add, CSV, admin password reset, spam protection.
2. **File uploads.**
3. **Reminders and email password reset.** Blocked until Collective Labs has a domain.

Each stage is tested and shipped before the next starts.

## Not included
WhatsApp automatic reminders, Google sign-in, team members sharing one request.

## Left to the builder
Table layout, page styling (follow the current subtle, mostly white look), form validation messages.

## Open question
Does Collective Labs own a domain, or will it buy one? This only affects stage 3.
