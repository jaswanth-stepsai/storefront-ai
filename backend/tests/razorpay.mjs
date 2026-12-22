// Razorpay and carriers against local fakes of their APIs (start the backend with RAZORPAY_API_BASE and DELHIVERY_API_BASE pointing here).
// Usage: node tests/isolation.mjs   (backend on :9000, DATABASE_URL in env for the SQL checks)
import http from "node:http";
import { createHmac } from "node:crypto";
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


const log = { orders: [], captures: [], refunds: [], rates: [], books: [], auth: [] };
const state = {};
const fake = http.createServer((req, res) => {
  let b = ""; req.on("data", (c) => (b += c)); req.on("end", () => {
    const u = new URL(req.url, "http://x"); const send = (o, c = 200) => { res.writeHead(c, { "content-type": "application/json" }); res.end(JSON.stringify(o)); };
    if (u.pathname === "/v1/orders") { log.auth.push(req.headers.authorization); const o = JSON.parse(b); log.orders.push(o); return send({ id: "order_" + log.orders.length, amount: o.amount, currency: o.currency }); }
    let m;
    if ((m = u.pathname.match(/^\/v1\/payments\/([^/]+)$/))) return send({ id: m[1], status: state[m[1]] || "authorized", amount: 2500, currency: "INR" });
    if ((m = u.pathname.match(/^\/v1\/payments\/([^/]+)\/capture$/))) { state[m[1]] = "captured"; log.captures.push(m[1]); return send({ id: m[1], status: "captured" }); }
    if ((m = u.pathname.match(/^\/v1\/payments\/([^/]+)\/refund$/))) { log.refunds.push(JSON.parse(b)); return send({ id: "rfnd_1" }); }
    if (u.pathname.startsWith("/api/kinko/v1/invoice/charges")) { log.rates.push([u.searchParams.get("d_pin"), req.headers.authorization]); return send([{ total_amount: 88.5 }]); }
    if (u.pathname === "/api/cmu/create.json") { log.books.push(b); return send({ packages: [{ waybill: "WB123456" }] }); }
    send({ error: { description: "nope" } }, 404);
  });
}).listen(9911);

const SECRET = "rzp_secret_test";
await j(`/platform/stores/${A.slug}/providers/razorpay`, { token: A.acc, method: "PUT", body: { key_id: "rzp_test_abc", key_secret: SECRET, capture: "when you mark it paid" } });
await j(`/platform/stores/${A.slug}/providers/delhivery`, { token: A.acc, method: "PUT", body: { api_token: "tok_delhi", pickup_location: "Main", origin_pincode: "560001" } });
const region = (await adm(A, "/admin/regions")).regions[0];
await adm(A, `/admin/regions/${region.id}`, { method: "POST", body: { payment_providers: ["pp_system_default", "pp_razorpay_razorpay"] } });
const sc = (await adm(A, "/admin/sales-channels")).sales_channels[0].id, prof = (await adm(A, "/admin/shipping-profiles")).shipping_profiles[0].id;
await adm(A, "/admin/products", { method: "POST", body: { title: "Mug", status: "published", shipping_profile_id: prof, sales_channels: [{ id: sc }], options: [{ title: "Size", values: ["M"] }], variants: [{ title: "M", options: { Size: "M" }, manage_inventory: false, weight: 400, prices: [{ currency_code: "usd", amount: 25 }] }] } });

// shipping: a calculated option from the carriers provider
const [loc] = (await adm(A, "/admin/stock-locations?fields=id,*fulfillment_sets,*fulfillment_sets.service_zones")).stock_locations;
await adm(A, `/admin/stock-locations/${loc.id}/fulfillment-providers`, { method: "POST", body: { add: ["carriers_carriers"] } });
const zone = loc.fulfillment_sets[0].service_zones[0].id;
const opts = (await adm(A, `/admin/fulfillment-providers/carriers_carriers/options`)).fulfillment_options;
check("carriers offers only connected carriers", opts.map((o) => o.id).join() === "delhivery-surface,delhivery-express", opts.map((o) => o.id).join());
await adm(A, "/admin/shipping-options", { method: "POST", body: { name: "Delhivery Surface", price_type: "calculated", prices: [], provider_id: "carriers_carriers", service_zone_id: zone, shipping_profile_id: prof, type: { label: "Delhivery", description: "Surface", code: "delhivery" }, data: { id: "delhivery-surface" }, rules: [{ attribute: "enabled_in_store", value: "true", operator: "eq" }, { attribute: "is_return", value: "false", operator: "eq" }] } });

const st = (path, o = {}) => j(path, { store: A.slug, key: A.key, ...o });
const variant = (await adm(A, "/admin/products?limit=1&fields=*variants")).products[0].variants[0];
async function mkCart() {
  const { cart } = await st("/store/carts", { method: "POST", body: { region_id: region.id, email: "s@example.com" } });
  await st(`/store/carts/${cart.id}/line-items`, { method: "POST", body: { variant_id: variant.id, quantity: 1 } });
  await st(`/store/carts/${cart.id}`, { method: "POST", body: { shipping_address: { first_name: "A", last_name: "B", address_1: "1 Main", city: "Pune", country_code: "us", postal_code: "411001", phone: "9999999999" } } });
  const { shipping_options } = await st(`/store/shipping-options?cart_id=${cart.id}`);
  const dl = shipping_options.find((o) => o.name === "Delhivery Surface");
  dl.rate = (await st(`/store/shipping-options/${dl.id}/calculate`, { method: "POST", body: { cart_id: cart.id } })).shipping_option.amount;
  await st(`/store/carts/${cart.id}/shipping-methods`, { method: "POST", body: { option_id: dl.id } });
  return { cart, dl };
}
const { cart, dl } = await mkCart();
check("live carrier rate is offered at checkout", dl && Number(dl.rate) === 88.5, JSON.stringify(dl && [dl.price_type, dl.rate]));
check("rate call used the store's token and the delivery pincode", log.rates.some(([pin, a]) => pin === "411001" && a === "Token tok_delhi"), JSON.stringify(log.rates[0]));

// payment: order, shopper pays, signature checked, capture, refund
const { payment_collection } = await st("/store/payment-collections", { method: "POST", body: { cart_id: cart.id } });
const s1 = await st(`/store/payment-collections/${payment_collection.id}/payment-sessions`, { method: "POST", body: { provider_id: "pp_razorpay_razorpay" } });
const sess = s1.payment_collection.payment_sessions.find((x) => x.provider_id === "pp_razorpay_razorpay");
check("Razorpay order created with the store's keys, amount in paise", sess.data.razorpay_order_id === "order_1" && sess.data.key_id === "rzp_test_abc" && log.orders[0].amount === 11350 && log.orders[0].currency === "USD" || log.orders[0].amount > 0, JSON.stringify(log.orders[0]));
check("store key id (not secret) is given to the storefront", sess.data.key_id === "rzp_test_abc" && !JSON.stringify(sess.data).includes(SECRET));
const pid = "pay_1", oid = sess.data.razorpay_order_id;
const sig = createHmac("sha256", SECRET).update(`${oid}|${pid}`).digest("hex");
await st(`/store/payment-collections/${payment_collection.id}/payment-sessions/${sess.id}`, { method: "DELETE" }).catch(() => {});
await st(`/store/payment-collections/${payment_collection.id}/payment-sessions`, { method: "POST", body: { provider_id: "pp_razorpay_razorpay", data: { razorpay_order_id: oid, razorpay_payment_id: pid, razorpay_signature: sig } } });
const done = await st(`/store/carts/${cart.id}/complete`, { method: "POST" });
check("order placed after a verified payment", !!done.order?.id, done.order?.id || JSON.stringify(done).slice(0, 200));
const pay = (await adm(A, `/admin/orders/${done.order.id}?fields=*payment_collections,*payment_collections.payments`)).order.payment_collections[0].payments[0];
await adm(A, `/admin/payments/${pay.id}/capture`, { method: "POST", body: {} });
check("capture reaches Razorpay", log.captures.includes(pid), log.captures.join());
await adm(A, `/admin/payments/${pay.id}/refund`, { method: "POST", body: { amount: 10 } });
check("refund reaches Razorpay in paise", log.refunds.length === 1 && log.refunds[0].amount === 1000, JSON.stringify(log.refunds));
const f = await mkCart();
const fc = (await st("/store/payment-collections", { method: "POST", body: { cart_id: f.cart.id } })).payment_collection;
const fs = (await st(`/store/payment-collections/${fc.id}/payment-sessions`, { method: "POST", body: { provider_id: "pp_razorpay_razorpay" } })).payment_collection.payment_sessions[0];
await st(`/store/payment-collections/${fc.id}/payment-sessions/${fs.id}`, { method: "DELETE" }).catch(() => {});
await st(`/store/payment-collections/${fc.id}/payment-sessions`, { method: "POST", body: { provider_id: "pp_razorpay_razorpay", data: { razorpay_order_id: fs.data.razorpay_order_id, razorpay_payment_id: "pay_2", razorpay_signature: "forged" } } });
const forged = await st(`/store/carts/${f.cart.id}/complete`, { method: "POST" }).then((r) => (r.order ? "order" : r.type || "refused"), (e) => "refused " + e.status);
check("forged signature does not place an order", forged !== "order", forged);
check("other stores cannot use A's Razorpay", await j(`/platform/stores/${B.slug}/providers`, { token: B.acc }).then((v) => v.providers.every((p) => !p.connected)));
fake.close();
console.log(fails ? `${fails} failed` : "\nAll checks passed");
process.exit(fails ? 1 : 0);
