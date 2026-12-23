// Storefront data layer. Talks only to the backend: its public storefront endpoint and Medusa's Store API
// (selected per store with x-store, and limited by the storefront's publishable key). Works on the server and in the browser.
import type { Spec } from "./spec";

const PUBLIC_API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:9000";
const base = () => (typeof window === "undefined" ? process.env.API_URL || PUBLIC_API : PUBLIC_API);

export class StoreError extends Error {}
export type Store = { slug: string; name: string; spec: Spec; store: string | null; publishable_key: string | null; region_id: string | null; sales_channel_id: string | null; currency: string; regions: Region[] };
export type Region = { id: string; name: string; currency: string; countries: [code: string, name: string][] };

const cache = new Map<string, { at: number; store: Store | null }>();

// The region a shopper chose, kept in a cookie so the server draws the right prices.
export const regionCookie = (slug: string) => `region_${slug.split("~")[0]}`;
const chosenRegion = (slug: string) => (typeof document === "undefined" ? undefined : document.cookie.split("; ").find((c) => c.startsWith(`${regionCookie(slug)}=`))?.split("=")[1]);

// The storefront record plus the region its prices are shown in: the shopper's choice, or the store's first.
export async function loadStoreOrNull(slug: string, wanted = chosenRegion(slug)): Promise<Store | null> {
  const hit = cache.get(slug);
  if (hit && Date.now() - hit.at < (typeof window === "undefined" ? 0 : 5000)) return hit.store;
  const r = await fetch(`${base()}/public/storefronts/${encodeURIComponent(slug)}`, { cache: "no-store" }).catch(() => null);
  if (!r?.ok) { cache.set(slug, { at: Date.now(), store: null }); return null; }
  const d = await r.json();
  const s: Store = { slug: d.slug, name: d.name ?? d.slug, spec: d.spec, store: d.store, publishable_key: d.publishable_key, sales_channel_id: d.sales_channel_id, region_id: null, currency: "usd", regions: [] };
  if (s.store && s.publishable_key) {
    const reg = await read<{ regions: any[] }>(s, "/store/regions?limit=100&fields=id,name,currency_code,*countries").catch(() => null);
    s.regions = (reg?.regions ?? []).map((r) => ({ id: r.id, name: r.name, currency: r.currency_code, countries: (r.countries ?? []).map((c: any) => [c.iso_2, c.display_name]).sort((a: string[], b: string[]) => a[1].localeCompare(b[1])) }));
    const own = s.regions.find((r) => r.id === wanted) ?? s.regions[0];
    s.region_id = own?.id ?? null; s.currency = own?.currency ?? "usd";
  }
  cache.set(slug, { at: Date.now(), store: s });
  return s;
}
export async function loadStore(slug: string, wanted?: string): Promise<Store> {
  const s = await loadStoreOrNull(slug, wanted);
  if (!s) throw new StoreError("Storefront not found");
  return s;
}

export async function sf<T>(s: Pick<Store, "store" | "publishable_key">, path: string, init: RequestInit & { token?: string | null } = {}): Promise<T> {
  const { token, ...rest } = init;
  const r = await fetch(base() + path, {
    ...rest, cache: "no-store",
    headers: { "content-type": "application/json", "x-store": s.store ?? "", "x-publishable-api-key": s.publishable_key ?? "", ...(token && { authorization: `Bearer ${token}` }), ...rest.headers },
  });
  const text = await r.text();
  let body: any = {}; try { body = text ? JSON.parse(text) : {}; } catch { /* not json */ }
  if (!r.ok) throw new StoreError(friendly(body.message, r.status));
  return body as T;
}
// Catalog reads on the server are shared between shoppers for a few seconds. The editor's preview always reads fresh.
const memo = new Map<string, { until: number; value: Promise<unknown> }>();
function read<T>(s: Store, path: string): Promise<T> {
  if (typeof window !== "undefined" || s.slug.includes("~")) return sf<T>(s, path);
  const key = `${s.store} ${s.publishable_key} ${path}`, now = Date.now(), hit = memo.get(key);
  if (hit && hit.until > now) return hit.value as Promise<T>;
  if (memo.size > 1000) for (const [k, v] of memo) if (v.until <= now || memo.size > 2000) memo.delete(k);
  const value = sf<T>(s, path);
  memo.set(key, { until: now + 15_000, value });
  value.catch(() => memo.delete(key));
  return value;
}
const friendly = (m: string | undefined, status: number) => (status >= 500 || !m ? "Something went wrong. Please try again." : m);
const enc = encodeURIComponent;

export type Variant = { id: string; title: string; price: number; inStock: boolean; stock: number | null; currency: string };
export type Product = {
  id: string; title: string; handle: string; description: string; thumbnail: string | null; images: string[]; created: string;
  collection: { id: string; title: string; handle: string } | null; variants: Variant[]; price: number; currency: string; soldOut: boolean;
};
export type Collection = { id: string; title: string; handle: string };

const FIELDS = "id,title,handle,description,thumbnail,created_at,*images,*collection,*variants,*variants.calculated_price,+variants.inventory_quantity";

function shape(p: any): Product {
  // an option without a price in this region cannot be bought here
  const variants: Variant[] = (p.variants ?? []).filter((v: any) => v.calculated_price?.calculated_amount != null).map((v: any) => ({
    id: v.id, title: v.title, price: v.calculated_price.calculated_amount, currency: v.calculated_price.currency_code ?? "usd",
    inStock: !v.manage_inventory || (v.inventory_quantity ?? 0) > 0 || v.allow_backorder === true,
    stock: v.manage_inventory ? v.inventory_quantity ?? 0 : null,
  }));
  const images: string[] = (p.images ?? []).map((i: any) => i.url);
  return {
    id: p.id, title: p.title, handle: p.handle, description: p.description ?? "", created: p.created_at,
    thumbnail: p.thumbnail ?? images[0] ?? null, images: images.length ? images : p.thumbnail ? [p.thumbnail] : [],
    collection: p.collection ? { id: p.collection.id, title: p.collection.title, handle: p.collection.handle } : null,
    variants, price: variants.length ? Math.min(...variants.map((v) => v.price)) : 0, currency: variants[0]?.currency ?? "usd", soldOut: variants.length > 0 && variants.every((v) => !v.inStock),
  };
}

// A storefront with no store yet shows sample products so the design can be judged.
const SAMPLE_NAMES = ["Everyday essential", "Classic favourite", "Limited edition", "Signature piece", "Weekend pick", "Gift set", "New arrival", "Customer favourite"];
function sample(): Product[] {
  return SAMPLE_NAMES.map((t, i) => {
    const img = `${PUBLIC_API}/public/art?h=${(i * 47) % 360}&t=${enc(t)}`;
    return { id: `sample_${i}`, title: t, handle: `sample-${i}`, description: "Sample product. Connect a store to show your own.", thumbnail: img, images: [img], created: `2026-01-0${i + 1}`,
      collection: null, variants: [{ id: `sv_${i}`, title: "Default", price: 20 + i * 5, currency: "usd", inStock: false, stock: 0 }], price: 20 + i * 5, currency: "usd", soldOut: false };
  });
}

const list = async (s: Store, query: string) => {
  const d = await read<{ products: unknown[]; count: number }>(s, `/store/products?region_id=${s.region_id}&fields=${enc(FIELDS)}&${query}`);
  return { products: d.products.map(shape).filter((p) => p.variants.length), count: d.count };
};
// Every product with only the named fields, page by page.
async function everyProduct(s: Store, fields: string, query = ""): Promise<any[]> {
  const out: any[] = [];
  for (let offset = 0; ; offset += 200) {
    const d = await read<{ products: any[]; count: number }>(s, `/store/products?region_id=${s.region_id}&limit=200&offset=${offset}&order=id&fields=${enc(fields)}${query}`);
    out.push(...d.products);
    if (!d.products.length || out.length >= d.count) return out;
  }
}
export const productLinks = async (s: Store): Promise<{ handle: string; updated_at: string }[]> => (s.store && s.publishable_key ? everyProduct(s, "id,handle,updated_at") : []);
export async function getProduct(s: Store, handle: string): Promise<Product | null> {
  if (!s.store || !s.publishable_key) return sample().find((p) => p.handle === handle) ?? null;
  return (await list(s, `handle=${enc(handle)}`)).products[0] ?? null;
}
export async function allCollections(s: Store): Promise<Collection[]> {
  if (!s.store || !s.publishable_key) return [];
  const d = await read<{ collections: Collection[] }>(s, "/store/collections?limit=100&fields=id,title,handle");
  return d.collections.map((c) => ({ id: c.id, title: c.title, handle: c.handle }));
}

export type Sort = "new" | "price-asc" | "price-desc" | "name";
export type Find = { q?: string; collection?: string; sort?: Sort; min?: number; max?: number; page?: number; per?: number };
export async function queryProducts(s: Store, o: Find) {
  const sort = o.sort ?? "new", per = o.per ?? 12, page = Math.max(1, Math.floor(o.page ?? 1)), offset = (page - 1) * per;
  const done = (products: Product[], total: number) => ({ products, total, pages: Math.max(1, Math.ceil(total / per)), page });
  if (!s.store || !s.publishable_key) {
    const q = (o.q ?? "").toLowerCase();
    const all = o.collection ? [] : sample().filter((p) => p.title.toLowerCase().includes(q) && p.price >= (o.min ?? 0) && p.price <= (o.max ?? Infinity)).sort(order(sort));
    return done(all.slice(offset, offset + per), all.length);
  }
  const match = `${o.q ? `&q=${enc(o.q)}` : ""}${o.collection ? `&collection_id[]=${enc(o.collection)}` : ""}`;
  if (!sort.startsWith("price") && o.min == null && o.max == null) {
    const d = await list(s, `limit=${per}&offset=${offset}&order=${sort === "name" ? "title" : "-created_at"}${match}`);
    return done(d.products, d.count);
  }
  // Prices depend on region, sales and rules, so the Store API cannot sort by them: read every price, then only the page's products.
  // shortcut: fine for a few thousand products, use Medusa's index module beyond that.
  const priced = (await everyProduct(s, "id,title,created_at,*variants.calculated_price", match)).map(shape)
    .filter((p) => p.variants.length && p.price >= (o.min ?? 0) && p.price <= (o.max ?? Infinity)).sort(order(sort));
  const ids = priced.slice(offset, offset + per).map((p) => p.id);
  const full = ids.length ? (await list(s, `limit=${per}&${ids.map((id) => `id[]=${id}`).join("&")}`)).products : [];
  return done(ids.flatMap((id) => full.find((p) => p.id === id) ?? []), priced.length);
}
export const order = (sort: Sort) => (a: Product, b: Product) => sort === "price-asc" ? a.price - b.price : sort === "price-desc" ? b.price - a.price : sort === "name" ? a.title.localeCompare(b.title) : a.created < b.created ? 1 : a.created > b.created ? -1 : 0;

// ---------- cart and checkout (browser) ----------
export type CartView = {
  id: string; region_id: string; currency: string; subtotal: number; shipping: number; tax: number; discount: number; total: number; codes: string[];
  items: { id: string; title: string; variant: string; thumbnail: string | null; quantity: number; unit: number; handle: string | null }[];
};
function shapeCart(c: any): CartView {
  return {
    id: c.id, region_id: c.region_id, currency: c.currency_code ?? "usd", subtotal: c.item_subtotal ?? c.subtotal ?? 0, shipping: c.shipping_subtotal ?? c.shipping_total ?? 0, tax: c.tax_total ?? 0,
    discount: c.discount_total ?? 0, total: c.total ?? 0, codes: (c.promotions ?? []).map((p: any) => p.code).filter(Boolean),
    items: (c.items ?? []).map((i: any) => ({ id: i.id, title: i.product_title ?? i.title, variant: i.variant_title ?? "", thumbnail: i.thumbnail ?? null, quantity: i.quantity, unit: i.unit_price, handle: i.product_handle ?? null })),
  };
}
const CF = "*items,+items.thumbnail,*promotions";
const cartUrl = (id: string, extra = "") => `/store/carts/${id}${extra}`;
const fetchCart = async (s: Store, id: string, token?: string | null) => shapeCart((await sf<{ cart: unknown }>(s, `${cartUrl(id)}?fields=${enc(CF)}`, { token })).cart);

export const shopperKey = (slug: string) => `shopper:${slug}`;
export const shopperToken = (slug: string) => (typeof window === "undefined" ? null : localStorage.getItem(shopperKey(slug)));

export const cart = {
  get: (s: Store, id: string) => fetchCart(s, id, shopperToken(s.slug)),
  async add(s: Store, id: string | null, variantId: string, quantity: number) {
    const token = shopperToken(s.slug);
    if (!id) {
      const created = await sf<{ cart: { id: string } }>(s, "/store/carts", { method: "POST", token, body: JSON.stringify({ region_id: s.region_id, sales_channel_id: s.sales_channel_id ?? undefined }) });
      id = created.cart.id;
    }
    await sf(s, cartUrl(id, "/line-items"), { method: "POST", token, body: JSON.stringify({ variant_id: variantId, quantity }) });
    return fetchCart(s, id, token);
  },
  async set(s: Store, id: string, lineId: string, quantity: number) {
    const token = shopperToken(s.slug);
    if (quantity < 1) await sf(s, cartUrl(id, `/line-items/${lineId}`), { method: "DELETE", token });
    else await sf(s, cartUrl(id, `/line-items/${lineId}`), { method: "POST", token, body: JSON.stringify({ quantity }) });
    return fetchCart(s, id, token);
  },
  async code(s: Store, id: string, code: string) {
    const token = shopperToken(s.slug);
    await sf(s, cartUrl(id, "/promotions"), { method: "POST", token, body: JSON.stringify({ promo_codes: [code.trim()] }) }).catch(() => { throw new StoreError("That code isn't valid."); });
    const c = await fetchCart(s, id, token);
    if (!c.codes.some((x) => x.toLowerCase() === code.trim().toLowerCase())) throw new StoreError("That code isn't valid.");
    return c;
  },
  // the same cart with another region's prices
  async region(s: Store, id: string, region_id: string) {
    await sf(s, cartUrl(id), { method: "POST", token: shopperToken(s.slug), body: JSON.stringify({ region_id }) });
  },
  async uncode(s: Store, id: string, code: string) {
    const token = shopperToken(s.slug);
    await sf(s, cartUrl(id, "/promotions"), { method: "DELETE", token, body: JSON.stringify({ promo_codes: [code] }) });
    return fetchCart(s, id, token);
  },
};

const script = (src: string) => new Promise<void>((resolve, reject) => {
  const t = document.createElement("script");
  t.src = src; t.onload = () => resolve(); t.onerror = () => { t.remove(); reject(new StoreError("We couldn't load the payment form. Please check your connection and try again.")); };
  document.head.appendChild(t);
});
// Stripe's own card form: card details go from the shopper's browser straight to Stripe.
export async function stripeForm(d: Record<string, any>, into: HTMLElement) {
  if (!(window as any).Stripe) await script("https://js.stripe.com/v3/");
  const stripe = (window as any).Stripe(d.publishable_key);
  const elements = stripe.elements({ clientSecret: d.client_secret });
  elements.create("payment").mount(into);
  return async (return_url: string) => {
    const { error, paymentIntent } = await stripe.confirmPayment({ elements, redirect: "if_required", confirmParams: { return_url } });
    const status = (paymentIntent ?? error?.payment_intent)?.status;
    if (!["succeeded", "requires_capture", "processing"].includes(status)) throw new StoreError(error?.message ?? "The payment didn't go through. Please try again.");
  };
}

function razorpayPopup(s: Store, d: Record<string, any>, email: string): Promise<Record<string, string>> {
  return new Promise((resolve, reject) => {
    const open = () => new (window as any).Razorpay({
      key: d.key_id, order_id: d.razorpay_order_id, amount: d.amount, currency: d.currency, name: s.name, prefill: { email },
      handler: (r: Record<string, string>) => resolve({ razorpay_order_id: r.razorpay_order_id, razorpay_payment_id: r.razorpay_payment_id, razorpay_signature: r.razorpay_signature }),
      modal: { ondismiss: () => reject(new StoreError("The payment was cancelled. You have not been charged.")) },
    }).open();
    if ((window as any).Razorpay) open();
    else script("https://checkout.razorpay.com/v1/checkout.js").then(open).catch(reject);
  });
}

export type Option = { id: string; name: string; amount: number; description: string; unavailable?: boolean };
const PAY = { stripe: "pp_stripe_stripe", razorpay: "pp_razorpay_razorpay", later: "pp_system_default" };
export type Pay = keyof typeof PAY;
export const checkout = {
  // what the merchant turned on for this region, and we know how to show
  async methods(s: Store, region: string): Promise<Pay[]> {
    const { payment_providers } = await sf<{ payment_providers: { id: string }[] }>(s, `/store/payment-providers?region_id=${region}`, { token: shopperToken(s.slug) });
    return (Object.keys(PAY) as Pay[]).filter((k) => payment_providers.some((p) => p.id === PAY[k]));
  },
  async address(s: Store, id: string, email: string, a: Record<string, string>): Promise<Option[]> {
    const token = shopperToken(s.slug);
    const address = { first_name: a.first_name, last_name: a.last_name, address_1: a.address_1, city: a.city, province: a.province, postal_code: a.postal_code, country_code: a.country_code, phone: a.phone };
    await sf(s, cartUrl(id), { method: "POST", token, body: JSON.stringify({ email, shipping_address: address, billing_address: address }) })
      .catch(() => { throw new StoreError("We can't ship to this address yet."); });
    const { shipping_options } = await sf<{ shipping_options: any[] }>(s, `/store/shipping-options?cart_id=${id}`, { token });
    // carrier options (Delhivery, FedEx ...) are priced live for this cart
    return Promise.all(shipping_options.map(async (o) => {
      let amount = o.amount;
      if (o.price_type === "calculated") amount = await sf<{ shipping_option: { amount: number } }>(s, `/store/shipping-options/${o.id}/calculate`, { method: "POST", token, body: JSON.stringify({ cart_id: id }) }).then((r) => r.shipping_option.amount, () => null);
      return { id: o.id, name: o.name, amount: amount ?? 0, description: o.type?.description ?? "", unavailable: amount == null };
    })).then((list) => list.filter((o) => !o.unavailable));
  },
  // choosing how to ship settles the final amount
  async ship(s: Store, id: string, optionId: string) {
    const token = shopperToken(s.slug);
    await sf(s, cartUrl(id, "/shipping-methods"), { method: "POST", token, body: JSON.stringify({ option_id: optionId }) });
    return fetchCart(s, id, token);
  },
  async start(s: Store, id: string, pay: Pay, data?: Record<string, string>): Promise<{ url: string; id: string; data: Record<string, any> }> {
    const token = shopperToken(s.slug);
    const { payment_collection } = await sf<{ payment_collection: { id: string } }>(s, "/store/payment-collections", { method: "POST", token, body: JSON.stringify({ cart_id: id }) });
    const url = `/store/payment-collections/${payment_collection.id}/payment-sessions`;
    const r = await sf<{ payment_collection: { payment_sessions: { id: string; provider_id: string; data: Record<string, any> }[] } }>(s, url, { method: "POST", token, body: JSON.stringify({ provider_id: PAY[pay], data }) });
    const own = r.payment_collection.payment_sessions.find((x) => x.provider_id === PAY[pay])!;
    return { url, id: own.id, data: own.data };
  },
  // Razorpay: order on the server, shopper pays in Razorpay's popup, then the proof of payment goes back on a new session
  async razorpay(s: Store, id: string, email: string) {
    const sess = await checkout.start(s, id, "razorpay");
    const paid = await razorpayPopup(s, sess.data, email);
    await sf(s, `${sess.url}/${sess.id}`, { method: "DELETE", token: shopperToken(s.slug) }).catch(() => {});
    await checkout.start(s, id, "razorpay", paid);
  },
  async finish(s: Store, id: string) {
    const done = await sf<{ type: string; order?: { display_id: number; email: string } }>(s, cartUrl(id, "/complete"), { method: "POST", token: shopperToken(s.slug) });
    if (done.type !== "order" || !done.order) throw new StoreError("We couldn't place the order. Please check your details and try again.");
    return { number: done.order.display_id, email: done.order.email };
  },
};

// ---------- shopper accounts (Medusa customers of this store) ----------
export type Shopper = { id: string; email: string; name: string; address: Record<string, string> | null };
const ORDER_FIELDS = "id,display_id,created_at,status,fulfillment_status,total,subtotal,discount_total,shipping_total,currency_code,email,*items,+items.thumbnail";
export type OrderView = { id: string; display_id: number; created_at: string; status: string; fulfillment_status: string; total: number; subtotal: number; discount_total: number; shipping_total: number; currency_code: string; email: string;
  items: { id: string; title: string; variant: string; thumbnail: string | null; quantity: number; unit: number }[] };
const shapeOrder = (o: any): OrderView => ({ ...o, items: (o.items ?? []).map((i: any) => ({ id: i.id, title: i.product_title ?? i.title, variant: i.variant_title ?? "", thumbnail: i.thumbnail ?? null, quantity: i.quantity, unit: i.unit_price })) });

export const shopper = {
  async login(s: Store, email: string, password: string) {
    const r = await sf<{ token: string }>(s, "/auth/customer/emailpass", { method: "POST", body: JSON.stringify({ email, password }) }).catch(() => { throw new StoreError("Wrong email or password."); });
    localStorage.setItem(shopperKey(s.slug), r.token);
  },
  async register(s: Store, name: string, email: string, password: string) {
    const reg = await sf<{ token: string }>(s, "/auth/customer/emailpass/register", { method: "POST", body: JSON.stringify({ email, password }) }).catch(() => { throw new StoreError("An account with this email may already exist. Try logging in."); });
    const [first, ...rest] = name.trim().split(" ");
    await sf(s, "/store/customers", { method: "POST", token: reg.token, body: JSON.stringify({ email, first_name: first || undefined, last_name: rest.join(" ") || undefined }) });
    await shopper.login(s, email, password);
  },
  logout: (s: Store) => localStorage.removeItem(shopperKey(s.slug)),
  async me(s: Store): Promise<Shopper | null> {
    const token = shopperToken(s.slug);
    if (!token) return null;
    try {
      const { customer: c } = await sf<{ customer: any }>(s, "/store/customers/me?fields=*addresses", { token });
      const a = c.addresses?.[0];
      return { id: c.id, email: c.email, name: [c.first_name, c.last_name].filter(Boolean).join(" "), address: a ? { first_name: a.first_name, last_name: a.last_name, address_1: a.address_1, city: a.city, province: a.province, postal_code: a.postal_code, country_code: a.country_code, phone: a.phone } : null };
    } catch { localStorage.removeItem(shopperKey(s.slug)); return null; }
  },
  async save(s: Store, me: Shopper, name: string, address: Record<string, string> | null) {
    const token = shopperToken(s.slug);
    const [first, ...rest] = name.trim().split(" ");
    await sf(s, "/store/customers/me", { method: "POST", token, body: JSON.stringify({ first_name: first || undefined, last_name: rest.join(" ") || undefined }) });
    if (address) {
      const { customer } = await sf<{ customer: { addresses?: { id: string }[] } }>(s, "/store/customers/me?fields=*addresses", { token });
      const existing = customer.addresses?.[0];
      if (existing) await sf(s, `/store/customers/me/addresses/${existing.id}`, { method: "POST", token, body: JSON.stringify(address) });
      else await sf(s, "/store/customers/me/addresses", { method: "POST", token, body: JSON.stringify(address) });
    }
  },
  async orders(s: Store): Promise<OrderView[]> {
    const { orders } = await sf<{ orders: any[] }>(s, `/store/orders?limit=100&order=-created_at&fields=${enc(ORDER_FIELDS)}`, { token: shopperToken(s.slug) });
    return orders.map(shapeOrder);
  },
  async order(s: Store, id: string): Promise<OrderView | null> {
    try { return shapeOrder((await sf<{ order: any }>(s, `/store/orders/${id}?fields=${enc(ORDER_FIELDS)}`, { token: shopperToken(s.slug) })).order); } catch { return null; }
  },
};

// ---------- contact and newsletter (backend public endpoints) ----------
export async function post(slug: string, what: "contact" | "newsletter", body: object) {
  const r = await fetch(`${PUBLIC_API}/public/storefronts/${encodeURIComponent(slug.split("~")[0])}/${what}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  if (!r.ok) throw new StoreError((await r.json().catch(() => ({}))).message || "Something went wrong. Please try again.");
}
