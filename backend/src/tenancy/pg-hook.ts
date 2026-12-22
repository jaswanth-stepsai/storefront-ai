// Points every pooled Medusa database connection at the current store.
// Each store has its own schema and its own database role. On checkout the connection is switched to the
// request's store; with no store in context it is switched to a role that can read nothing (strict) or,
// during boot, to the template schema ("public"). So code that forgets the context fails instead of reading another store.
import { currentTenant, roleOf, schemaOf, SLUG_RE } from "./context";

const BOOT_SCHEMA = process.env.BOOT_SCHEMA || "public";
let strict = false;
export const enableStrictTenancy = () => { strict = true; };

type Conn = { __tenant?: string; query: (sql: string) => Promise<unknown> };

async function apply(conn: Conn) {
  const t = currentTenant();
  if (!t && strict && process.env.DEBUG_TENANT) console.error("NO TENANT CONTEXT\n" + new Error().stack);
  const want = t ? t.slug : strict ? "!none" : "!boot";
  if (conn.__tenant === want) return;
  let sql: string;
  if (t) {
    if (!SLUG_RE.test(t.slug)) throw new Error("bad store slug");
    // The template lives in "public" and is never on a store's path: a missing table fails instead of falling back to it.
    sql = `RESET ROLE; SET search_path TO "${schemaOf(t.slug)}"; SET ROLE "${roleOf(t.slug)}"`;
  } else if (strict) {
    sql = `RESET ROLE; SET search_path TO "$user"; SET ROLE "st_none"`;
  } else {
    sql = `RESET ROLE; SET search_path TO "${BOOT_SCHEMA}"`;
  }
  await conn.query(sql);
  conn.__tenant = want;
}

// eslint-disable-next-line @typescript-eslint/no-require-imports
const Client = require("knex/lib/client");
if (!Client.prototype.__tenantPatched) {
  const acquire = Client.prototype.acquireConnection;
  Client.prototype.acquireConnection = async function (this: { releaseConnection: (c: Conn) => unknown }) {
    const conn: Conn = await acquire.call(this);
    try { await apply(conn); } catch (e) { await this.releaseConnection(conn); throw e; }
    return conn;
  };
  Client.prototype.__tenantPatched = true;
}
