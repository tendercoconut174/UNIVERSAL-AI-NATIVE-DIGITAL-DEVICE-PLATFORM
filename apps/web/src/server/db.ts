import "server-only";
import { attachDatabasePool } from "@vercel/functions";
import { Pool } from "pg";
import { SCHEMA, type Db } from "./schema";

const url = () => process.env.DATABASE_URL || process.env.POSTGRES_URL;
export const hasDb = () => !!url();

let ready: Promise<Db> | undefined;
async function open(): Promise<Db> {
  const pool = new Pool({ connectionString: url(), max: 5, idleTimeoutMillis: 5000, connectionTimeoutMillis: 10_000 });
  // A connection that drops while idle must not take the server down with it.
  pool.on("error", (e) => console.error("database connection lost:", e.message));
  attachDatabasePool(pool);
  try {
    const c = await pool.connect();
    try {
      // Several servers can start at the same moment. The lock makes them take turns.
      await c.query("begin");
      await c.query("select pg_advisory_xact_lock(740211)");
      for (const s of SCHEMA) await c.query(s);
      await c.query("commit");
    } catch (e) {
      await c.query("rollback").catch(() => {});
      throw e;
    } finally {
      c.release();
    }
  } catch (e) {
    await pool.end().catch(() => {});
    throw e;
  }
  return { query: async (text, params) => ({ rows: (await pool.query(text, params)).rows }) };
}
/** The database, with its tables made. After a failure the next call tries again. */
export const db = (): Promise<Db> => (ready ??= open().catch((e) => { ready = undefined; throw e; }));
