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
];
