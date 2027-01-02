-- Learner accounts (roadmap month 1). Idempotent: safe to run repeatedly.
-- The app also creates these on first database use (src/server/schema.ts);
-- this file exists so the schema can be reviewed/applied explicitly.
-- Accounts stay off until LEARNER_SESSION_SECRET is set, whatever tables exist.

create table if not exists learners (
    id uuid primary key default gen_random_uuid(),
    email text not null unique,
    password text not null,
    age_band text not null check (age_band in ('under-13','13-17','18-plus')),
    guardian_email text,
    guardian_consent_at timestamptz,
    analytics_consent boolean not null default false,
    guardian_analytics_consent boolean not null default false,
    created_at timestamptz not null default now()
  );

create table if not exists learner_sessions (
    token text primary key,
    learner uuid not null references learners(id) on delete cascade,
    ends_at timestamptz not null
  );

create index if not exists learner_sessions_learner on learner_sessions (learner);

create index if not exists learner_tries_who on learner_tries (who, at);

create table if not exists learner_state (
    learner uuid primary key references learners(id) on delete cascade,
    state jsonb not null,
    updated_at timestamptz not null default now()
  );

create table if not exists learner_resets (
    token text primary key,
    learner uuid not null references learners(id) on delete cascade,
    ends_at timestamptz not null
  );

create table if not exists analytics_counts (
    day date not null, kind text not null, domain text not null,
    slug text not null default '', bucket text not null default '',
    n int not null default 0,
    primary key (day, kind, domain, slug, bucket)
  );

create table if not exists analytics_learners (
    day date not null, learner_hash text not null,
    primary key (day, learner_hash)
  );

alter table learners add column if not exists guardian_analytics_consent boolean not null default false;
