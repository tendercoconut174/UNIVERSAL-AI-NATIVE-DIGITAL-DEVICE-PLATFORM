/** What every query needs. A pg pool fits, and so does the database inside the tests. */
export interface Db { query<R>(text: string, params?: unknown[]): Promise<{ rows: R[] }> }

/** Two pages opened within this time belong to one visit. */
export const VISIT_ENDS = "30 minutes";
/** Somebody whose page reported within this time is here now. The page reports once a minute. */
export const HERE_NOW = "5 minutes";

/**
 * Made on first use, so that a new database needs no preparation.
 * A visitor is a random number from a cookie. No address, browser or name is ever written down.
 */
export const SCHEMA = [
  `create table if not exists visitors (
    id uuid primary key,
    first_at timestamptz not null default now(),
    seen_at timestamptz not null default now(),
    visit uuid not null,
    visits int not null default 1
  )`,
  `create table if not exists views (
    id uuid primary key default gen_random_uuid(),
    visitor uuid not null,
    visit uuid not null,
    first_visit boolean not null,
    at timestamptz not null default now(),
    seen_at timestamptz not null default now(),
    seconds int not null default 0,
    path text not null,
    course text,
    lesson text,
    country char(2)
  )`,
  "create index if not exists views_at on views (at)",
  "create index if not exists views_seen_at on views (seen_at)",
  "create index if not exists views_visit on views (visit, at)",
  "create index if not exists views_course on views (course, at)",
  `create table if not exists admin (
    only_one boolean primary key default true check (only_one),
    password text not null,
    used_code text not null,
    changed_at timestamptz not null default now()
  )`,
  "create table if not exists admin_sessions (token text primary key, ends_at timestamptz not null)",
  "create table if not exists admin_tries (who text not null, at timestamptz not null default now())",
  // Learner accounts (roadmap month 1). Made always, used only when
  // LEARNER_SESSION_SECRET is set; without it accounts do not exist and
  // these tables stay empty. Passwords are scrypt hashes, session and
  // reset tokens are stored hashed, analytics hold no name or address.
  `create table if not exists learners (
    id uuid primary key default gen_random_uuid(),
    email text not null unique,
    password text not null,
    age_band text not null check (age_band in ('under-13','13-17','18-plus')),
    guardian_email text,
    guardian_consent_at timestamptz,
    analytics_consent boolean not null default false,
    guardian_analytics_consent boolean not null default false,
    created_at timestamptz not null default now()
  )`,
  `create table if not exists learner_sessions (
    token text primary key,
    learner uuid not null references learners(id) on delete cascade,
    ends_at timestamptz not null
  )`,
  "create index if not exists learner_sessions_learner on learner_sessions (learner)",
  "create table if not exists learner_tries (who text not null, at timestamptz not null default now())",
  "create index if not exists learner_tries_who on learner_tries (who, at)",
  `create table if not exists learner_state (
    learner uuid primary key references learners(id) on delete cascade,
    state jsonb not null,
    updated_at timestamptz not null default now()
  )`,
  `create table if not exists learner_resets (
    token text primary key,
    learner uuid not null references learners(id) on delete cascade,
    ends_at timestamptz not null
  )`,
  `create table if not exists analytics_counts (
    day date not null, kind text not null, domain text not null,
    slug text not null default '', bucket text not null default '',
    n int not null default 0,
    primary key (day, kind, domain, slug, bucket)
  )`,
  "alter table learners add column if not exists guardian_analytics_consent boolean not null default false",
  `create table if not exists analytics_learners (
    day date not null, learner_hash text not null,
    primary key (day, learner_hash)
  )`,
];
