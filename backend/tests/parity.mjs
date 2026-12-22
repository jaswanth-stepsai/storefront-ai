// (Only list routes that exist in Medusa 2.18.) A new store answers every list screen of Medusa's Admin the way a fresh Medusa does.
// Run with the backend up:  node tests/parity.mjs
const B = process.env.API || "http://localhost:9000";
const j = async (path, o = {}) => { const r = await fetch(B + path, { ...o, headers: { "content-type": "application/json", ...o.headers }, body: o.body && JSON.stringify(o.body) }); return { status: r.status, body: await r.json().catch(() => ({})) }; };
const email = `parity${Date.now()}@example.com`;
const { body: { token } } = await j("/platform/auth/signup", { method: "POST", body: { name: "Parity", email, password: "password123" } });
const { body: { store } } = await j("/platform/stores", { method: "POST", headers: { authorization: `Bearer ${token}` }, body: { name: "Parity Store" } });
const { body: { token: t } } = await j(`/platform/stores/${store.slug}/session`, { method: "POST", headers: { authorization: `Bearer ${token}` } });
const H = { authorization: `Bearer ${t}`, "x-store": store.slug };
const paths = ["users/me", "stores", "orders", "draft-orders", "products", "product-variants", "product-tags", "product-types", "product-categories", "collections", "inventory-items", "reservations", "customers", "customer-groups", "promotions", "campaigns", "price-lists", "price-preferences", "regions", "currencies", "tax-regions", "tax-rates", "return-reasons", "refund-reasons", "sales-channels", "stock-locations", "shipping-profiles", "shipping-options", "shipping-option-types", "fulfillment-providers", "payments", "api-keys", "invites", "users", "notifications", "workflows-executions", "returns", "claims", "exchanges"];
let bad = 0;
for (const p of paths) {
  const r = await j(`/admin/${p}`, { headers: H });
  const ok = r.status === 200;
  if (!ok) bad++;
  console.log(ok ? "PASS" : "FAIL", `/admin/${p}`, r.status, ok ? "" : JSON.stringify(r.body).slice(0, 100));
}
const prov = await j("/admin/payments/payment-providers", { headers: H });
console.log(prov.status === 200 ? "PASS" : "FAIL", "payment providers", (prov.body.payment_providers || []).map((x) => x.id).join(", "));
console.log(bad ? `${bad} failed` : "All checks passed");
process.exit(bad ? 1 : 0);
