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
