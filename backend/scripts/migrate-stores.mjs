// Brings every store's schema up to the template's version. Runs after `medusa db:migrate`, which only updates the template.
// Stores that are already up to date are skipped, so a normal start costs one query per store.
// Usage: DATABASE_URL=... node scripts/migrate-stores.mjs [store-slug]
import { spawn } from "node:child_process";
import pg from "pg";

const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
await db.connect();
const id = (s) => `"${s.replace(/"/g, '""')}"`;
const known = (await db.query("SELECT to_regclass('platform.stores') t")).rows[0].t;
const stores = known ? (await db.query("SELECT slug FROM platform.stores WHERE status = 'active' AND ($1::text IS NULL OR slug = $1) ORDER BY slug", [process.argv[2] ?? null])).rows.map((r) => r.slug) : [];

// how many of the template's migrations this store has not run
const DONE = { mikro_orm_migrations: "name", link_module_migrations: "table_name", script_migrations: "script_name" };
async function behind(schema) {
  let n = 0;
  for (const [table, col] of Object.entries(DONE)) {
    if (!(await db.query("SELECT to_regclass($1) t", [`public.${table}`])).rows[0].t) continue;
    if (!(await db.query("SELECT to_regclass($1) t", [`${schema}.${table}`])).rows[0].t) { n++; continue; }
    n += Number((await db.query(`SELECT count(*) c FROM (SELECT ${col} FROM public.${table} EXCEPT SELECT ${col} FROM ${id(schema)}.${table}) x`)).rows[0].c);
  }
  return n;
}
const migrate = (schema) => new Promise((resolve) => {
  spawn("./node_modules/.bin/medusa", ["db:migrate", "--execute-safe-links"], { stdio: "inherit", env: { ...process.env, BOOT_SCHEMA: schema } }).on("exit", (code) => resolve(code === 0)).on("error", () => resolve(false));
});

const failed = [];
for (const slug of stores) {
  const schema = `store_${slug}`; // as in src/tenancy/context.ts
  const n = await behind(schema).catch((e) => { console.error(`${slug}: ${e.message}`); return -1; });
  if (n === 0) continue;
  console.log(`${slug}: ${n} to run`);
  if (n < 0 || !(await migrate(schema)) || (await behind(schema))) { failed.push(slug); continue; }
  // tables made just now belong to the admin user; the store's own role needs them too
  const role = id(`st_${slug}`);
  await db.query(`GRANT ALL ON ALL TABLES IN SCHEMA ${id(schema)} TO ${role}; GRANT ALL ON ALL SEQUENCES IN SCHEMA ${id(schema)} TO ${role}`);
}
await db.end();
console.log(failed.length ? `Not up to date: ${failed.join(", ")}` : `All ${stores.length} stores are up to date`);
process.exit(failed.length ? 1 : 0);
