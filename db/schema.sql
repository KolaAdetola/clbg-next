-- Collective Labs Opportunities (Neon Postgres). Run once: npm run db:setup  (or paste into the Neon SQL Editor)
create extension if not exists "pgcrypto";

create table if not exists opportunities (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  type text not null default 'Competition',
  organiser text,
  description text,
  offer text,                          -- what winning is worth
  eligibility text,
  deadline timestamptz not null,
  external_url text,                   -- where students apply or read more
  sectors text[] not null default '{}',
  stages text[] not null default '{}',
  status text not null default 'draft' check (status in ('draft','published','closed')),
  created_at timestamptz not null default now()
);
create index if not exists opportunities_deadline_idx on opportunities (deadline);

create table if not exists admins (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  password_hash text not null,
  created_at timestamptz not null default now()
);

-- ---------- Applicant tracking (stage 1) ----------
-- Added with "create ... if not exists", so running this file again keeps every existing row.

-- Students and startup founders who asked Collective Labs for help.
create table if not exists students (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null unique,                -- stored lower-case
  whatsapp text,                             -- digits with the country code, e.g. 2348031234567
  password_hash text,                        -- bcrypt; null for people an exec added by hand, until they set one
  consent_at timestamptz,                    -- when they agreed that admins may see their details and contact them
  added_by_admin boolean not null default false,
  created_at timestamptz not null default now()
);

-- One request for help per person per opportunity. Notes and the assigned exec are for admins only.
create table if not exists help_requests (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references students(id) on delete cascade,
  opportunity_id uuid not null references opportunities(id) on delete cascade,
  applicant_type text not null default 'student' check (applicant_type in ('student','startup')),
  team_name text,
  idea text,
  help text[] not null default '{}',
  stage text not null default 'New' check (stage in ('New','Helping','Submitted','Won','Not selected')),
  assigned_admin_id uuid references admins(id) on delete set null,
  notes text,
  source text not null default 'student' check (source in ('student','manual')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (student_id, opportunity_id)
);
create index if not exists help_requests_opportunity_idx on help_requests (opportunity_id);
create index if not exists help_requests_stage_idx on help_requests (stage);

-- One-time password reset links that an admin sends on WhatsApp. Only a hash of the token is stored.
create table if not exists password_resets (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references students(id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_by uuid references admins(id) on delete set null,
  created_at timestamptz not null default now()
);

-- ---------- Sign-up question, apply tracking and follow-up ----------
-- Startup or developer, and when they agreed that Apply taps are recorded. Both empty until the person answers.
alter table students add column if not exists kind text check (kind in ('startup','developer'));
alter table students add column if not exists tracking_consent_at timestamptz;

-- What they study at Nile University. nile_student is empty until they have been asked, and false for anyone who is not
-- a student there, who has none of the other three. The choices are in src/lib/studies.ts; a department can also be typed.
alter table students add column if not exists nile_student boolean;
alter table students add column if not exists level text check (level in ('100','200','300','400','500','600','Postgraduate'));
alter table students add column if not exists faculty text;
alter table students add column if not exists department text;

-- Who a listing is for, and when it was first published (later edits never change it).
alter table opportunities add column if not exists audience text not null default 'both' check (audience in ('startup','developer','both'));
alter table opportunities add column if not exists published_at timestamptz;
update opportunities set published_at = created_at where published_at is null and status <> 'draft';

-- One record per person per opportunity: they opened the application. It does not mean they submitted it.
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

-- The bell. One item of each kind per person per opportunity, kept as history after it is read.
create table if not exists notifications (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references students(id) on delete cascade,
  opportunity_id uuid not null references opportunities(id) on delete cascade,
  kind text not null check (kind in ('follow_up','new_opportunity','deadline')),
  created_at timestamptz not null default now(),
  read_at timestamptz,
  unique (student_id, opportunity_id, kind)
);

-- ---------- Phone notifications ----------
-- When a bell item was sent to the person's phone. Empty for items that were never sent.
alter table notifications add column if not exists pushed_at timestamptz;

-- One browser on one phone or computer, and who turned notifications on there.
create table if not exists push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references students(id) on delete cascade,
  endpoint text not null unique,             -- the address the browser's push service gave this device
  p256dh text not null,                      -- the device's own keys: messages are encrypted for it
  auth text not null,
  created_at timestamptz not null default now()
);
create index if not exists push_subscriptions_student_idx on push_subscriptions (student_id);
