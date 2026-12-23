// S5: providers are per store.
// Usage: node tests/isolation.mjs   (backend on :9000, DATABASE_URL in env for the SQL checks)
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


// Per-store providers: the same Stripe provider id answers differently in each store.
// alpha saves a (fake) key and reaches Stripe, beta has none and is told so. Nothing is shared.
await adm(A, `/platform/stores/${A.slug}/providers/stripe`, { token: A.acc, method: "PUT", body: { publishable_key: "pk_test_x", api_key: "sk_test_not_a_real_key_000000", capture: "when you mark it paid" } }).catch(() => {});
const ctx = {};
for (const s of [A, B]) {
  const region = (await adm(s, "/admin/regions")).regions[0];
  await adm(s, `/admin/regions/${region.id}`, { method: "POST", body: { payment_providers: ["pp_system_default", "pp_stripe_stripe"] } });
  const sc = (await adm(s, "/admin/sales-channels")).sales_channels[0].id, prof = (await adm(s, "/admin/shipping-profiles")).shipping_profiles[0].id;
  await adm(s, "/admin/products", { method: "POST", body: { title: "P", status: "published", shipping_profile_id: prof, sales_channels: [{ id: sc }], options: [{ title: "Size", values: ["M"] }], variants: [{ title: "M", options: { Size: "M" }, manage_inventory: false, prices: [{ currency_code: "usd", amount: 20 }] }] } });
  ctx[s.slug] = region;
}
async function pay(s) {
  const variant = (await adm(s, "/admin/products?limit=1&fields=*variants")).products[0].variants[0];
  const st = (o) => j(o.path, { store: s.slug, key: s.key, ...o });
  const { cart } = await st({ path: "/store/carts", method: "POST", body: { region_id: ctx[s.slug].id, email: "shopper@example.com" } });
  await st({ path: `/store/carts/${cart.id}/line-items`, method: "POST", body: { variant_id: variant.id, quantity: 1 } });
  const { payment_collection } = await st({ path: "/store/payment-collections", method: "POST", body: { cart_id: cart.id } });
  return st({ path: `/store/payment-collections/${payment_collection.id}/payment-sessions`, method: "POST", body: { provider_id: "pp_stripe_stripe" } }).then(() => "ok", (e) => e.message);
}
const [ra, rb] = await Promise.all([pay(A), pay(B)]);
check("store without keys is told card payments aren't set up", /isn't set up for this store/.test(rb), rb.slice(0, 160));
check("store with its own key reaches Stripe (and not the 'not set up' answer)", ra !== "ok" ? !/isn't set up/.test(ra) : true, ra.slice(0, 160));
const view = await j(`/platform/stores/${A.slug}/providers`, { token: A.acc });
check("secret is masked when read back", view.providers.find((p) => p.id === "stripe").values.api_key.startsWith("••••"));
const other = await j(`/platform/stores/${B.slug}/providers`, { token: B.acc });
check("other store sees nothing connected", other.providers.every((p) => !p.connected));
check("catalog lists payment and shipping providers", view.providers.some((p) => p.category === "shipping" && p.status === "ready"));
console.log(fails ? `${fails} failed` : "\nAll checks passed");
process.exit(fails ? 1 : 0);
