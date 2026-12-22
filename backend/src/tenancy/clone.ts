import { Pool } from "pg";
import { roleOf, schemaOf, SLUG_RE } from "./context";

const TEMPLATE = process.env.BOOT_SCHEMA || "public";
const admin = new Pool({ connectionString: process.env.DATABASE_URL, max: 2 });
const ident = (s: string) => `"${s.replace(/"/g, '""')}"`;

// Creates a store's own schema as an exact copy of the migrated template (tables, indexes, constraints,
// foreign keys, enums, sequences and the template's rows), plus the store's own database role.
export async function createStoreSchema(slug: string) {
  if (!SLUG_RE.test(slug)) throw new Error("bad store slug");
  const S = schemaOf(slug), R = roleOf(slug), T = TEMPLATE;
  const c = await admin.connect();
  try {
    await c.query("BEGIN");
    // 1. read the template's shape with every name fully qualified
    await c.query("SET LOCAL search_path TO pg_catalog");
    const rep = (x: string) => x.replace(new RegExp(`\\b${T}\\.`, "g"), `${ident(S)}.`);
    const enums = (await c.query(`SELECT t.typname n, array_agg(e.enumlabel::text ORDER BY e.enumsortorder) l FROM pg_type t JOIN pg_namespace ns ON ns.oid=t.typnamespace
      JOIN pg_enum e ON e.enumtypid=t.oid WHERE ns.nspname=$1 GROUP BY 1`, [T])).rows;
    const seqs = (await c.query(`SELECT sequencename n, start_value s, increment_by i, last_value l FROM pg_sequences WHERE schemaname=$1`, [T])).rows;
    const tables = (await c.query(`SELECT tablename n FROM pg_tables WHERE schemaname=$1`, [T])).rows.map((r) => r.n as string);
    const cols = (await c.query(`SELECT c.relname t, a.attname col, pg_get_expr(d.adbin, d.adrelid) def,
        (SELECT typname FROM pg_type WHERE oid=a.atttypid AND typtype='e') en
      FROM pg_attribute a JOIN pg_class c ON c.oid=a.attrelid JOIN pg_namespace n ON n.oid=c.relnamespace
      LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum
      WHERE n.nspname=$1 AND c.relkind='r' AND a.attnum>0 AND NOT a.attisdropped ORDER BY a.attnum`, [T])).rows;
    const fks = (await c.query(`SELECT cl.relname t, co.conname n, pg_get_constraintdef(co.oid) d FROM pg_constraint co
      JOIN pg_class cl ON cl.oid=co.conrelid JOIN pg_namespace ns ON ns.oid=cl.relnamespace WHERE ns.nspname=$1 AND co.contype='f'`, [T])).rows;

    // 2. build the store's schema; unqualified names now resolve to it
    await c.query(`CREATE SCHEMA ${ident(S)}`);
    await c.query(`SET LOCAL search_path TO ${ident(S)}, pg_catalog`);
    for (const e of enums) await c.query(`CREATE TYPE ${ident(S)}.${ident(e.n)} AS ENUM (${e.l.map((x: string) => `'${x.replace(/'/g, "''")}'`).join(",")})`);
    for (const s of seqs) {
      await c.query(`CREATE SEQUENCE ${ident(S)}.${ident(s.n)} START ${s.s} INCREMENT ${s.i}`);
      if (s.l) await c.query(`SELECT pg_catalog.setval('${ident(S)}.${ident(s.n)}', ${s.l})`);
    }
    for (const t of tables) await c.query(`CREATE TABLE ${ident(S)}.${ident(t)} (LIKE ${ident(T)}.${ident(t)} INCLUDING ALL)`);
    for (const col of cols) {
      if (!col.en && !(col.def && col.def.includes(`${T}.`))) continue;
      const tc = `${ident(S)}.${ident(col.t)}`;
      if (col.def) await c.query(`ALTER TABLE ${tc} ALTER COLUMN ${ident(col.col)} DROP DEFAULT`);
      if (col.en) await c.query(`ALTER TABLE ${tc} ALTER COLUMN ${ident(col.col)} TYPE ${ident(S)}.${ident(col.en)} USING ${ident(col.col)}::text::${ident(S)}.${ident(col.en)}`);
      if (col.def) await c.query(`ALTER TABLE ${tc} ALTER COLUMN ${ident(col.col)} SET DEFAULT ${rep(col.def)}`);
    }
    for (const t of tables) {
      const own = cols.filter((x) => x.t === t);
      const list = own.map((x) => ident(x.col)).join(",");
      const sel = own.map((x) => (x.en ? `${ident(x.col)}::text::${ident(S)}.${ident(x.en)}` : ident(x.col))).join(",");
      await c.query(`INSERT INTO ${ident(S)}.${ident(t)} (${list}) SELECT ${sel} FROM ${ident(T)}.${ident(t)}`);
    }
    for (const f of fks) await c.query(`ALTER TABLE ${ident(S)}.${ident(f.t)} ADD CONSTRAINT ${ident(f.n)} ${rep(f.d)}`);

    await c.query(`DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='${R}') THEN CREATE ROLE ${ident(R)} NOLOGIN; END IF; END $$`);
    await c.query(`GRANT ${ident(R)} TO CURRENT_USER`);
    await c.query(`GRANT USAGE ON SCHEMA ${ident(S)} TO ${ident(R)}`);
    await c.query(`GRANT ALL ON ALL TABLES IN SCHEMA ${ident(S)} TO ${ident(R)}`);
    await c.query(`GRANT ALL ON ALL SEQUENCES IN SCHEMA ${ident(S)} TO ${ident(R)}`);
    await c.query("COMMIT");
  } catch (e) {
    await c.query("ROLLBACK").catch(() => {});
    throw e;
  } finally {
    c.release();
  }
}

export async function dropStoreSchema(slug: string) {
  if (!SLUG_RE.test(slug)) throw new Error("bad store slug");
  await admin.query(`DROP SCHEMA IF EXISTS ${ident(schemaOf(slug))} CASCADE`);
  await admin.query(`DROP ROLE IF EXISTS ${ident(roleOf(slug))}`);
}

// A role that can read nothing; used when no store is in context.
export async function ensureNoneRole() {
  await admin.query(`DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='st_none') THEN CREATE ROLE st_none NOLOGIN; END IF; END $$`);
  await admin.query(`GRANT st_none TO CURRENT_USER`);
  await admin.query(`GRANT USAGE ON SCHEMA public TO st_none`);
}
