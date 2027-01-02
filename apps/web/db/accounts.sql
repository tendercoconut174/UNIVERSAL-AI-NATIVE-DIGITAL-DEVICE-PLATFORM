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

-- Recorded results, portfolio, credentials (roadmap month 2, stage 3).
-- Written only by server code; synced client state cannot create them.
create table if not exists exam_sittings (
    id uuid primary key default gen_random_uuid(),
    learner uuid not null references learners(id) on delete cascade,
    domain text not null, course text not null,
    seed text not null,
    started_at timestamptz not null default now(),
    submitted_at timestamptz
  );

create index if not exists exam_sittings_learner on exam_sittings (learner, domain, course);

create table if not exists recorded_results (
    id uuid primary key default gen_random_uuid(),
    learner uuid not null references learners(id) on delete cascade,
    kind text not null check (kind in ('exam','capstone')),
    domain text not null, course text not null,
    brief_id text,
    score double precision not null,
    passed boolean not null,
    detail jsonb not null default '{}'::jsonb,
    source_key text not null,
    created_at timestamptz not null default now(),
    unique (learner, kind, source_key)
  );

create index if not exists recorded_results_learner on recorded_results (learner, domain, course, created_at);

create table if not exists portfolio_profiles (
    learner uuid primary key references learners(id) on delete cascade,
    slug text not null unique,
    display_name text not null default '',
    is_public boolean not null default false,
    guardian_public_consent boolean not null default false,
    updated_at timestamptz not null default now()
  );

create table if not exists credentials (
    id text primary key,
    learner uuid not null references learners(id) on delete cascade,
    domain text not null, course text not null,
    credential jsonb not null,
    issued_at timestamptz not null default now(),
    revoked_at timestamptz,
    revocation_reason text
  );

create unique index if not exists credentials_active on credentials (learner, domain, course) where revoked_at is null;

create index if not exists credentials_learner on credentials (learner);
