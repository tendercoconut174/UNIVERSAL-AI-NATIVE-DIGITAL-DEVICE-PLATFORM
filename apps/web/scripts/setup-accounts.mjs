// Applies db/accounts.sql to DATABASE_URL/POSTGRES_URL. Idempotent.
// The app creates the same tables on first use; run this to prepare or
// verify a database explicitly. Accounts also need LEARNER_SESSION_SECRET.
import { readFileSync } from "node:fs";
import pg from "pg";

const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
if (!url) { console.error("Set DATABASE_URL (or POSTGRES_URL) first."); process.exit(1); }
const sql = readFileSync(new URL("../db/accounts.sql", import.meta.url), "utf8");
const client = new pg.Client({ connectionString: url });
await client.connect();
try {
  await client.query("begin");
  await client.query("select pg_advisory_xact_lock(740212)");
  await client.query(sql);
  await client.query("commit");
  console.log("Account tables are ready. Set LEARNER_SESSION_SECRET (32+ chars) to switch accounts on.");
} catch (e) {
  await client.query("rollback").catch(() => {});
  throw e;
} finally { await client.end(); }
