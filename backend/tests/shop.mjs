// Card payments (against a local fake of Stripe), regions, stock, and shops with many products, seen through the web app.
// Start the backend with STRIPE_API_BASE=http://host.docker.internal:9912, then: node tests/shop.mjs
import http from "node:http";
const API = process.env.API || "http://localhost:9000", WEB = process.env.WEB || "http://localhost:3000";
const j = async (path, { token, store, method = "GET", body, key } = {}) => {
  const r = await fetch(API + path, {
    method, headers: { "content-type": "application/json", ...(token && { authorization: `Bearer ${token}` }), ...(store && { "x-store": store }), ...(key && { "x-publishable-api-key": key }) },
    body: body && JSON.stringify(body),
  });
  const t = await r.text(); let d; try { d = JSON.parse(t); } catch { d = t; }
  if (!r.ok) throw Object.assign(new Error(`${method} ${path} ${r.status} ${t.slice(0, 300)}`), { status: r.status, d });
  return d;
};
let fails = 0;
const check = (name, ok, extra = "") => { console.log(`${ok ? "PASS" : "FAIL"}  ${name}${!ok && extra ? "  " + extra : ""}`); if (!ok) fails++; };
const run = crypto.randomUUID().slice(0, 8);

// ---------- a fake Stripe: payment intents that a "shopper" can pay ----------
const intents = {}, calls = [];
const fake = http.createServer((req, res) => {
  let b = ""; req.on("data", (c) => (b += c)); req.on("end", () => {
    const u = new URL(req.url, "http://x"), form = Object.fromEntries(new URLSearchParams(b)), [, , kind, id, act] = u.pathname.split("/");
    const send = (o, c = 200) => { res.writeHead(c, { "content-type": "application/json" }); res.end(JSON.stringify(o)); };
    calls.push({ path: u.pathname, auth: req.headers.authorization, form });
    if (kind === "refunds") return send({ id: "re_1", object: "refund", amount: Number(form.amount) });
    if (kind !== "payment_intents") return send({ error: { message: "nope" } }, 404);
    if (!id) { const n = `pi_${Object.keys(intents).length + 1}`; intents[n] = { id: n, object: "payment_intent", client_secret: `${n}_secret`, status: "requires_payment_method", amount: Number(form.amount), currency: form.currency, metadata: { session_id: form["metadata[session_id]"] }, automatic: form["automatic_payment_methods[enabled]"], capture_method: form.capture_method }; return send(intents[n]); }
    if (act === "cancel") intents[id].status = "canceled";
    else if (act === "capture") intents[id].status = "succeeded";
    else if (req.method === "POST" && form.amount) intents[id].amount = Number(form.amount);
    send(intents[id]);
  });
}).listen(9912);

// ---------- a store with a German region and a storefront ----------
const { token: acc } = await j("/platform/auth/signup", { method: "POST", body: { email: `shop-${run}@example.com`, name: "Shop Owner", password: "password123" } });
const { store } = await j("/platform/stores", { token: acc, method: "POST", body: { name: `Shop ${run}` } });
const { token } = await j(`/platform/stores/${store.slug}/session`, { token: acc, method: "POST" });
const adm = (path, body, method = body ? "POST" : "GET") => j(path, { token, store: store.slug, method, body });
const st = (path, body, method = body ? "POST" : "GET") => j(path, { store: store.slug, key: store.settings.publishable_key, method, body });
const providers = async (id) => (await st(`/store/payment-providers?region_id=${id}`)).payment_providers.map((p) => p.id).sort().join();

const [us] = (await adm("/admin/regions")).regions;
check("a new store offers paying later", (await providers(us.id)) === "pp_system_default", await providers(us.id));
const connect = (body) => j(`/platform/stores/${store.slug}/providers/stripe`, { token: acc, method: "PUT", body });
await connect({ publishable_key: "pk_test_shop", api_key: "sk_test_shop", capture: "when you mark it paid" });
check("connecting Stripe replaces paying later", (await providers(us.id)) === "pp_stripe_stripe", await providers(us.id));

const [shop] = (await adm("/admin/stores")).stores;
await adm(`/admin/stores/${shop.id}`, { supported_currencies: [{ currency_code: "usd", is_default: true }, { currency_code: "eur" }] });
const { region: de } = await adm("/admin/regions", { name: "Germany", currency_code: "eur", countries: ["de"], payment_providers: ["pp_stripe_stripe"] });
const sc = (await adm("/admin/sales-channels")).sales_channels[0].id, prof = (await adm("/admin/shipping-profiles")).shipping_profiles[0].id;
const { collection } = await adm("/admin/collections", { title: "Mugs" });
const [loc] = (await adm("/admin/stock-locations")).stock_locations;

// 230 products: number n costs n dollars; every tenth is a mug; only the first 220 are sold in Germany
const product = (n) => ({ title: `Item ${String(n).padStart(3, "0")}`, status: "published", shipping_profile_id: prof, collection_id: n % 10 === 0 ? collection.id : undefined, sales_channels: [{ id: sc }], options: [{ title: "Size", values: ["M"] }], variants: [{ title: "M", options: { Size: "M" }, manage_inventory: false, prices: [{ currency_code: "usd", amount: n }, ...(n <= 220 ? [{ currency_code: "eur", amount: n * 2 }] : [])] }] });
for (let i = 1; i <= 230; i += 46) await adm("/admin/products/batch", { create: Array.from({ length: 46 }, (_, k) => product(i + k)) });

const { storefront } = await j("/platform/storefronts", { token: acc, method: "POST", body: { name: `Front ${run}`, sample: true } });
await j(`/platform/storefronts/${storefront.slug}/link`, { token: acc, method: "PUT", body: { store: store.slug } });
await j(`/platform/storefronts/${storefront.slug}/publish`, { token: acc, method: "POST" });
const page = async (path, region) => { const r = await fetch(`${WEB}/s/${storefront.slug}${path}`, { headers: region ? { cookie: `region_${storefront.slug}=${region}` } : {} }); return { status: r.status, html: (await r.text()).replace(/<!-- -->/g, "") }; };
const items = (html) => [...new Set([...html.split("</main>")[0].matchAll(/\/p\/item-(\d+)/g)].map((m) => Number(m[1])))];

const first = await page("/products");
check("the shop counts every product", /23\d products/.test(first.html), first.html.match(/\d+ products?/)?.[0]);
const dear = items((await page("/products?sort=price-desc&min=1&max=230")).html);
check("highest price first, over all products", dear[0] === 230 && dear[11] === 219, dear.join());
const last = items((await page("/products?sort=price-asc&min=1&max=230&page=20")).html);
check("the last page holds the last products", last.join() === "229,230", last.join());
check("price filter", items((await page("/products?min=100&max=103&sort=price-asc")).html).join() === "100,101,102,103");
const mugs = await page("/collections/mugs");
check("a collection shows its products, beyond the newest ones", /23 products/.test(mugs.html) && items(mugs.html).length === 23, items(mugs.html).join());
check("search finds one of many", items((await page("/search?q=Item+007")).html).includes(7));

const eur = await page("/products?sort=price-desc&min=2", de.id);
check("a shopper in Germany sees euros and only what is sold there", items(eur.html)[0] === 220 && eur.html.includes("€440.00") && !eur.html.includes("/p/item-225"), items(eur.html).join());
check("shoppers can choose the region", first.html.includes("Germany (EUR)") && first.html.includes("United States (USD)"));
const map = await fetch(`${WEB}/s/${storefront.slug}/sitemap.xml`).then((r) => r.text());
check("the sitemap lists every product", (map.match(/\/p\//g) ?? []).length >= 230, String((map.match(/\/p\//g) ?? []).length));
check("the sitemap of a preview is not found", (await fetch(`${WEB}/s/${storefront.slug}~x/sitemap.xml`)).status === 404);
check("robots keeps carts out", (await fetch(`${WEB}/robots.txt`).then((r) => r.text())).includes("Disallow: /s/*/checkout"));

// ---------- paying by card ----------
const variant = (await adm("/admin/products?q=Item%20025&fields=*variants")).products[0].variants[0].id;
async function ready() {
  const { cart } = await st("/store/carts", { region_id: us.id, email: "s@example.com" });
  await st(`/store/carts/${cart.id}/line-items`, { variant_id: variant, quantity: 1 });
  await st(`/store/carts/${cart.id}`, { shipping_address: { first_name: "A", last_name: "B", address_1: "1 Main", city: "NYC", country_code: "us", postal_code: "10001" } });
  const { shipping_options } = await st(`/store/shipping-options?cart_id=${cart.id}`);
  await st(`/store/carts/${cart.id}/shipping-methods`, { option_id: shipping_options[0].id });
  const { payment_collection } = await st("/store/payment-collections", { cart_id: cart.id });
  return { id: cart.id, pay: (provider_id) => st(`/store/payment-collections/${payment_collection.id}/payment-sessions`, { provider_id }).then((r) => r.payment_collection.payment_sessions[0]) };
}
const c = await ready();
const free = await c.pay("pp_system_default").then(() => "allowed", (e) => e.status);
check("an order can't skip payment by asking for paying later", free === 400, String(free));
const sess = await c.pay("pp_stripe_stripe");
check("the card form gets the publishable key and never the secret one", sess.data.publishable_key === "pk_test_shop" && !!sess.data.client_secret && !JSON.stringify(sess).includes("sk_test_shop"));
check("Stripe is asked for the exact amount with the store's own key", intents[sess.data.id].amount === 3000 && intents[sess.data.id].currency === "usd" && intents[sess.data.id].automatic === "true" && calls[0].auth === "Bearer sk_test_shop", JSON.stringify(intents[sess.data.id]));
const early = await st(`/store/carts/${c.id}/complete`, {}).then((r) => r.type, () => "refused");
check("no order before the card is paid", early !== "order", early);
intents[sess.data.id].status = "requires_capture";
const done = await st(`/store/carts/${c.id}/complete`, {});
check("the order is placed once it is", done.type === "order", JSON.stringify(done).slice(0, 200));
const payment = (await adm(`/admin/orders/${done.order.id}?fields=*payment_collections,*payment_collections.payments`)).order.payment_collections[0].payments[0];
await adm(`/admin/payments/${payment.id}/capture`, {});
await adm(`/admin/payments/${payment.id}/refund`, { amount: 10 });
check("taking the money and refunding reach Stripe", intents[sess.data.id].status === "succeeded" && calls.some((x) => x.path === "/v1/refunds" && x.form.amount === "1000"));

await adm(`/admin/regions/${us.id}`, { payment_providers: ["pp_stripe_stripe", "pp_system_default"] });
await connect({ publishable_key: "pk_test_two", api_key: "sk_test_shop", capture: "when you mark it paid" });
check("saving keys again keeps the merchant's own choice", (await providers(us.id)) === "pp_stripe_stripe,pp_system_default", await providers(us.id));
await j(`/platform/stores/${store.slug}/providers/stripe`, { token: acc, method: "DELETE" });
check("removing Stripe leaves paying later", (await providers(us.id)) === "pp_system_default" && (await providers(de.id)) === "pp_system_default");

// ---------- stock ----------
const level = async (sku) => { const v = await st(`/store/products?region_id=${us.id}&handle=${sku}&fields=*variants,%2Bvariants.inventory_quantity,%2Bvariants.manage_inventory`); return v.products[0]?.variants[0]; };
const { product: few } = await adm("/admin/products", { ...product(900), variants: [{ title: "M", options: { Size: "M" }, manage_inventory: true, prices: [{ currency_code: "usd", amount: 9 }] }] });
const inv = (await adm(`/admin/products/${few.id}?fields=*variants.inventory_items`)).product.variants[0].inventory_items[0].inventory_item_id;
await adm(`/admin/inventory-items/${inv}/location-levels`, { location_id: loc.id, stocked_quantity: 3 });
check("the storefront knows how many are left", (await level(few.handle)).inventory_quantity === 3);
const made = (await adm("/admin/products?limit=300&fields=title,*variants")).products.filter((p) => !p.title.startsWith("Item"));
if (made.length) check("products made with the storefront are counted in stock", made.every((p) => p.variants.every((v) => v.manage_inventory)));

fake.close();
console.log(fails ? `${fails} failed` : "\nAll checks passed");
process.exit(fails ? 1 : 0);
