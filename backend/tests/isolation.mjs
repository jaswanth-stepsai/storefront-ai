// Spike S0 check: two stores on one backend stay separate under concurrent work.
// Usage: node tests/isolation.mjs   (backend on :9000, DATABASE_URL in env for the SQL checks)
import pg from "pg";
const API = process.env.API || "http://localhost:9000";
const j = async (path, { token, store, method = "GET", body, key } = {}) => {
  const r = await fetch(API + path, {
    method, headers: { "content-type": "application/json", ...(token && { authorization: `Bearer ${token}` }), ...(store && { "x-store": store }), ...(key && { "x-publishable-api-key": key }) },
    body: body && JSON.stringify(body),
  });
  const t = await r.text(); let d; try { d = JSON.parse(t); } catch { d = t; }
  if (!r.ok) throw Object.assign(new Error(`${method} ${path} ${r.status} ${t.slice(0, 300)}`), { status: r.status });
  return d;
};
let fails = 0;
const check = (name, ok, extra = "") => { console.log(`${ok ? "PASS" : "FAIL"}  ${name}${extra ? "  " + extra : ""}`); if (!ok) fails++; };
const run = Date.now().toString(36);

async function account(tag) {
  const email = `${tag}-${run}@example.com`;
  const r = await j("/platform/auth/signup", { method: "POST", body: { email, name: `${tag} Owner`, password: "password123" } });
  return r.token;
}
const stores = {};
for (const tag of ["alpha", "beta"]) {
  const acc = await account(tag);
  const { store } = await j("/platform/stores", { token: acc, method: "POST", body: { name: `Iso ${tag} ${run}` } });
  const { token } = await j(`/platform/stores/${store.slug}/session`, { token: acc, method: "POST" });
  stores[tag] = { slug: store.slug, token, acc, key: store.settings.publishable_key };
}
const A = stores.alpha, B = stores.beta;
const adm = (s, path, o = {}) => j(path, { token: s.token, store: s.slug, ...o });

// 1. different configuration per store
await adm(A, "/admin/regions", { method: "POST", body: { name: "Europe", currency_code: "eur", countries: ["de"] } }).catch(() => {});
await adm(A, "/admin/store-currencies".replace("store-currencies", "stores"), {}).catch(() => {});
const regA = (await adm(A, "/admin/regions")).regions.map((r) => r.name).sort();
const regB = (await adm(B, "/admin/regions")).regions.map((r) => r.name).sort();
check("regions differ per store", regA.join() !== regB.join(), `alpha=${regA} beta=${regB}`);

// 2. concurrent writes land in the right store
const N = 12;
const ctx = {};
for (const s of [A, B]) ctx[s.slug] = { sc: (await adm(s, "/admin/sales-channels")).sales_channels[0].id, prof: (await adm(s, "/admin/shipping-profiles")).shipping_profiles[0].id };
const mk = (s, title) => adm(s, "/admin/products", { method: "POST", body: { title, status: "published", shipping_profile_id: ctx[s.slug].prof, sales_channels: [{ id: ctx[s.slug].sc }],
  options: [{ title: "Size", values: ["M"] }], variants: [{ title: "M", options: { Size: "M" }, manage_inventory: false, prices: [{ currency_code: "usd", amount: 20 }] }] } });
await Promise.all([...Array(N * 2)].map((_, i) => mk(i % 2 ? B : A, `${(i % 2 ? B : A).slug}-p${i}`)));
const pa = (await adm(A, "/admin/products?limit=100")).products.map((p) => p.title);
const pb = (await adm(B, "/admin/products?limit=100")).products.map((p) => p.title);
check("alpha has only its products", pa.length === N && pa.every((t) => t.startsWith(A.slug)), `${pa.length}`);
check("beta has only its products", pb.length === N && pb.every((t) => t.startsWith(B.slug)), `${pb.length}`);

// 3. tokens and selectors
const cross = await adm({ ...B, token: A.token }, "/admin/products").then(() => 200, (e) => e.status);
check("alpha token rejected on beta", cross === 401, String(cross));
const none = await j("/admin/products", { token: A.token }).then(() => 200, (e) => e.status);
check("call without a store is rejected", none === 404, String(none));
const ghost = await j("/admin/products", { token: A.token, store: "nope_store" }).then(() => 200, (e) => e.status);
check("unknown store is rejected", ghost === 404 || ghost === 401, String(ghost));
const keyCross = await j("/store/products", { store: B.slug, key: A.key }).then(() => 200, (e) => e.status);
check("alpha publishable key rejected on beta", keyCross >= 400, String(keyCross));

// 4. a full purchase in both stores at the same time
async function buy(s) {
  const variant = (await adm(s, "/admin/products?limit=1&fields=*variants")).products[0].variants[0];
  const region = (await adm(s, "/admin/regions")).regions.find((r) => r.currency_code === "usd");
  const st = (o = {}) => j(o.path, { store: s.slug, key: s.key, ...o });
  const { cart } = await st({ path: "/store/carts", method: "POST", body: { region_id: region.id, email: "shopper@example.com", sales_channel_id: undefined } });
  await st({ path: `/store/carts/${cart.id}/line-items`, method: "POST", body: { variant_id: variant.id, quantity: 1 } });
  await st({ path: `/store/carts/${cart.id}`, method: "POST", body: { shipping_address: { first_name: "A", last_name: "B", address_1: "1 Main", city: "NYC", country_code: "us", postal_code: "10001" } } });
  const { shipping_options } = await st({ path: `/store/shipping-options?cart_id=${cart.id}` });
  await st({ path: `/store/carts/${cart.id}/shipping-methods`, method: "POST", body: { option_id: shipping_options[0].id } });
  const { payment_collection } = await st({ path: "/store/payment-collections", method: "POST", body: { cart_id: cart.id } });
  await st({ path: `/store/payment-collections/${payment_collection.id}/payment-sessions`, method: "POST", body: { provider_id: "pp_system_default" } });
  const done = await st({ path: `/store/carts/${cart.id}/complete`, method: "POST" });
  return done.order?.id;
}
const [oa, ob] = await Promise.all([buy(A), buy(B)]);
check("purchase completes in both stores at once", !!oa && !!ob, `${oa} ${ob}`);
const ordA = (await adm(A, "/admin/orders")).orders.map((o) => o.id), ordB = (await adm(B, "/admin/orders")).orders.map((o) => o.id);
check("each order is only in its own store", ordA.includes(oa) && !ordA.includes(ob) && ordB.includes(ob) && !ordB.includes(oa));

// 5. the database itself refuses cross-store reads
if (process.env.DATABASE_URL) {
  const c = new pg.Client({ connectionString: process.env.DATABASE_URL }); await c.connect();
  await c.query(`SET ROLE "st_${A.slug}"`);
  const own = await c.query(`SELECT count(*)::int n FROM "store_${A.slug}".product`).then((r) => r.rows[0].n, () => -1);
  const other = await c.query(`SELECT count(*)::int n FROM "store_${B.slug}".product`).then(() => "readable", () => "denied");
  const tmpl = await c.query(`SELECT count(*)::int n FROM public.product`).then(() => "readable", () => "denied");
  await c.query("RESET ROLE"); await c.query(`SET ROLE st_none`);
  const none = await c.query(`SELECT 1 FROM "store_${A.slug}".product`).then(() => "readable", () => "denied");
  check("store role reads its own data", own >= N);
  check("store role cannot read another store", other === "denied");
  check("store role cannot read the template", tmpl === "denied");
  check("no-store role cannot read any store", none === "denied");
  await c.end();
}
console.log(fails ? `\n${fails} check(s) failed` : "\nAll checks passed");
process.exit(fails ? 1 : 0);
