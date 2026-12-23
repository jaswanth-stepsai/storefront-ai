import type { MedusaContainer } from "@medusajs/framework/types";
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils";
import { createCollectionsWorkflow, createInventoryLevelsWorkflow, createProductsWorkflow } from "@medusajs/medusa/core-flows";
import { newId, q, q1 } from "./db";
import { slugify } from "./stores";
import { runWithTenant } from "../tenancy/context";
import type { Account } from "./auth";
import { editStore, generateStore, writePage, writeSection, type Generated, type Wishes } from "../generation/generate";
import { newSession } from "../generation/llm";
import { applyPreset, applyTemplate, normalizeSpec, shuffle, type ProductInput, type Spec } from "../generation/spec";
import { PRESETS, pick, templateById } from "../generation/catalog";

const PUBLIC_URL = () => process.env.PUBLIC_API_URL || "http://localhost:9000";
export class UserError extends Error { constructor(m: string, public status = 400) { super(m); } }

// ---------- access ----------
export const storeFor = async (account: Account, slug: string) =>
  q1("SELECT s.* FROM stores s JOIN store_members m ON m.store_id=s.id WHERE s.slug=$1 AND m.account_id=$2 AND s.status='active'", [slug, account.id]);

export async function storefrontFor(account: Account, slug: string) {
  const f = await q1(
    `SELECT f.*, s.slug AS store_slug, s.name AS store_name FROM storefronts f LEFT JOIN stores s ON s.id=f.store_id WHERE f.slug=$1`, [slug]);
  if (!f) return null;
  if (f.owner_id === account.id || account.is_staff) return f;
  if (f.store_id && (await q1("SELECT 1 FROM store_members WHERE store_id=$1 AND account_id=$2", [f.store_id, account.id]))) return f;
  return null;
}
// `spec` is what shoppers see; `draft` is the unpublished work, null when there is none.
const view = (f: any) => f && ({ id: f.id, slug: f.slug, name: f.name, status: f.status, store: f.store_slug ? { slug: f.store_slug, name: f.store_name } : null,
  sales_channel_id: f.sales_channel_id, created_at: f.created_at, updated_at: f.updated_at, spec: readSpec(f.spec),
  draft: f.draft ? readSpec(f.draft) : null, rev: f.rev, unpublished: !!f.draft, preview_slug: `${f.slug}~${f.preview_key}` });
export const storefrontView = view;
// Designs saved by an earlier engine are brought up to date when read.
export const readSpec = (spec: unknown) => { try { return normalizeSpec(spec); } catch { return spec; } };
export const workingSpec = (f: any) => normalizeSpec(f.draft ?? f.spec);

// Automatic history keeps the last 50 changes; saved and published versions stay.
export const addVersion = (storefrontId: string, spec: unknown, note: string, kind: "auto" | "saved" | "published" = "auto") =>
  q(`WITH old AS (DELETE FROM storefront_versions WHERE id IN (SELECT id FROM storefront_versions WHERE storefront_id=$2 AND kind='auto' ORDER BY created_at DESC OFFSET 49))
     INSERT INTO storefront_versions (id,storefront_id,spec,note,kind) VALUES ($1,$2,$3,$4,$5)`, [newId("ver"), storefrontId, JSON.stringify(spec), note.slice(0, 120), kind]);

export const CONFLICT = "This design was changed somewhere else in the meantime.";
// `rev` is the revision the change was made on: if the design has moved on since, nothing is written.
// Every change goes to the draft; shoppers see nothing until publish. Quick successive hand edits share one history entry.
export async function saveDraft(storefrontId: string, spec: Spec, note: string, rev?: number, merge = false) {
  const [ok] = await q("UPDATE storefronts SET draft = CASE WHEN spec = $2::jsonb THEN NULL ELSE $2::jsonb END, rev=rev+1, updated_at=now() WHERE id=$1 AND ($3::int IS NULL OR rev=$3) RETURNING id", [storefrontId, JSON.stringify(spec), rev ?? null]);
  if (!ok) throw new UserError(CONFLICT, 409);
  const last = merge ? await q1("SELECT id,note,kind, created_at > now() - interval '2 minutes' AS recent FROM storefront_versions WHERE storefront_id=$1 ORDER BY created_at DESC LIMIT 1", [storefrontId]) : null;
  if (last?.recent && last.kind === "auto" && last.note === note) await q("UPDATE storefront_versions SET spec=$2 WHERE id=$1", [last.id, JSON.stringify(spec)]);
  else await addVersion(storefrontId, spec, note);
}

export async function publish(f: any) {
  if (!f.draft) return;
  const spec = workingSpec(f);
  await q("UPDATE storefronts SET spec=$2, draft=NULL, name=$3, rev=rev+1, updated_at=now() WHERE id=$1", [f.id, JSON.stringify(spec), spec.name]);
  await addVersion(f.id, spec, "Published", "published");
}
export const discardDraft = (storefrontId: string) => q("UPDATE storefronts SET draft=NULL, rev=rev+1, updated_at=now() WHERE id=$1", [storefrontId]);

// ---------- products and collections in the linked store (Medusa workflows, in that store's context) ----------
const art = (title: string, hue: number) => `${PUBLIC_URL()}/public/art?h=${Math.round(hue)}&t=${encodeURIComponent(title.slice(0, 40))}`;

// 25 over 4 options: 7, 6, 6, 6
export const share = (total: number, parts: number, n: number) => Math.floor(total / parts) + (n < total % parts ? 1 : 0);

export async function addCatalog(scope: MedusaContainer, storeSlug: string, salesChannelId: string, products: ProductInput[], collections: string[]) {
  return runWithTenant(storeSlug, async () => {
    const query = scope.resolve(ContainerRegistrationKeys.QUERY);
    const fulfillment = scope.resolve(Modules.FULFILLMENT);
    const [profile] = await fulfillment.listShippingProfiles({ type: "default" });
    const { data: have } = await query.graph({ entity: "product_collection", fields: ["id", "title"] });
    const byName = new Map<string, string>(have.map((c: any) => [c.title, c.id]));
    const wanted = [...new Set([...collections, ...products.map((p) => p.collection)].filter(Boolean))].filter((n) => !byName.has(n));
    if (wanted.length) {
      const { result } = await createCollectionsWorkflow(scope).run({ input: { collections: wanted.map((title) => ({ title })) } });
      for (const c of result) byName.set(c.title, c.id);
    }
    const { data: handles } = await query.graph({ entity: "product", fields: ["handle"] });
    const used = new Set(handles.map((h: any) => h.handle));
    const uniq = (t: string) => { const b = slugify(t).replace(/_/g, "-") || "product"; let h = b; for (let i = 2; used.has(h); i++) h = `${b}-${i}`; used.add(h); return h; };
    if (!products.length) return 0;
    // priced for the region shoppers see first; without a price there they could not buy
    const { data: [region] } = await query.graph({ entity: "region", fields: ["currency_code"] });
    const currency_code = region?.currency_code ?? "usd";
    const { result: made } = await createProductsWorkflow(scope).run({
      input: {
        products: products.map((p) => {
          const opt = p.options[0] ?? { name: "Default", values: ["Default"] };
          return {
            title: p.title, handle: uniq(p.title), description: p.description, status: "published" as const,
            thumbnail: art(p.title, p.hue), images: [{ url: art(p.title, p.hue) }],
            collection_id: p.collection ? byName.get(p.collection) : undefined,
            shipping_profile_id: profile?.id, sales_channels: [{ id: salesChannelId }],
            options: [{ title: opt.name, values: opt.values }],
            variants: opt.values.map((v) => ({ title: v, options: { [opt.name]: v }, manage_inventory: true, prices: [{ currency_code, amount: p.price }] })),
          };
        }),
      },
    });
    // the number in stock is kept at the location this sales channel sells from, shared out over the options
    const { data: [channel] } = await query.graph({ entity: "sales_channel", fields: ["stock_locations.id"], filters: { id: salesChannelId } });
    const location_id = (channel as any)?.stock_locations?.[0]?.id;
    const { data: variants } = await query.graph({ entity: "product_variant", fields: ["product_id", "inventory_items.inventory_item_id"], filters: { product_id: made.map((p) => p.id) } });
    const levels = made.flatMap((p, i) => {
      const own = variants.filter((v: any) => v.product_id === p.id);
      return own.flatMap((v: any, n: number) => (v.inventory_items ?? []).map((x: any) => ({ inventory_item_id: x.inventory_item_id, location_id, stocked_quantity: share(products[i].stock, own.length, n) })));
    });
    if (location_id && levels.length) await createInventoryLevelsWorkflow(scope).run({ input: { inventory_levels: levels } });
    return products.length;
  });
}

// ---------- link a storefront to a store ----------
export async function linkStorefront(scope: MedusaContainer, account: Account, f: any, storeSlug: string, channelId?: string) {
  const store = await storeFor(account, storeSlug);
  if (!store) throw new UserError("You don't have access to that store.", 404);
  const info = await runWithTenant(storeSlug, async () => {
    const query = scope.resolve(ContainerRegistrationKeys.QUERY);
    const { data: channels } = await query.graph({ entity: "sales_channel", fields: ["id", "name"] });
    const { data: keys } = await query.graph({ entity: "api_key", fields: ["id", "token", "type", "revoked_at", "sales_channels.id"], filters: { type: "publishable" } });
    return { channels, keys: keys.filter((k: any) => !k.revoked_at) };
  });
  const ch = channelId ?? store.settings?.sales_channel_id ?? info.channels[0]?.id;
  if (!info.channels.some((c: any) => c.id === ch)) throw new UserError("That sales channel isn't in this store.");
  const key = info.keys.find((k: any) => k.sales_channels?.some((c: any) => c.id === ch));
  if (!key) throw new UserError("This sales channel has no publishable key yet. Create one in the store's settings first.");
  await q("UPDATE storefronts SET store_id=$2, sales_channel_id=$3, publishable_key=$4, updated_at=now() WHERE id=$1", [f.id, store.id, ch, key.token]);
  // a design made before a store was chosen brings its sample products along the first time
  if (f.pending?.products?.length || f.pending?.collections?.length) {
    await addCatalog(scope, storeSlug, ch, f.pending.products ?? [], f.pending.collections ?? []);
    await q("UPDATE storefronts SET pending=NULL WHERE id=$1", [f.id]);
  }
}

// ---------- create / generate / edit ----------
async function uniqueSlug(name: string) {
  const base = slugify(name).replace(/_/g, "-") || "storefront";
  let s = base;
  for (let i = 2; await q1("SELECT 1 FROM storefronts WHERE slug=$1", [s]); i++) s = `${base}-${i}`;
  return s;
}
export const friendlyAi = (e: unknown) => new UserError((e as Error).message.startsWith("The AI") ? (e as Error).message : "The AI service isn't available right now. Please try again.", 502);

export async function sampleSpec(name: string, wishes: Wishes = {}): Promise<Generated> {
  const spec = normalizeSpec({
    name, site: { lang: wishes.language }, tagline: "Made with care",
    nav: [{ label: "Shop", href: "/products" }, { label: "Collections", href: "/collections" }, { label: "Search", href: "/search" }],
    sections: [
      { type: "hero", headline: name, subheadline: "Welcome to our store.", ctaLabel: "Shop now" },
      { type: "products", title: "Featured products", columns: 4, limit: 8 },
      { type: "features", title: "Why shop with us", tone: "surface", items: [{ icon: "truck", title: "Fast delivery", text: "Ships in 2 days." }, { icon: "shield", title: "Secure checkout", text: "Your details are safe." }, { icon: "heart", title: "Made with care", text: "Quality you can feel." }] },
      { type: "newsletter", title: "Stay in the loop", text: "News and offers, no spam.", buttonLabel: "Subscribe" },
    ],
  });
  const styled = templateById(wishes.template) ? applyTemplate(spec, wishes.template!) : shuffle(applyPreset(spec, wishes.preset ?? pick(PRESETS).id), "all");
  // a style chosen next to a template replaces only the template's colors, fonts and shape
  return { message: "Your storefront is ready.", spec: wishes.template && wishes.preset ? applyPreset(styled, wishes.preset) : styled, products: [], collections: [] };
}

export async function createStorefront(scope: MedusaContainer, account: Account, o: { name?: string; brief?: string; store?: string; sales_channel_id?: string; sample?: boolean } & Wishes) {
  const brief = (o.brief || "").trim();
  if (!brief && !o.name?.trim()) throw new UserError("Describe your business or give the storefront a name.");
  if (o.store && !(await storeFor(account, o.store))) throw new UserError("You don't have access to that store.", 404);
  let gen: Generated;
  if (brief && !o.sample) { try { gen = await generateStore(brief, o); } catch (e) { throw friendlyAi(e); } }
  else gen = await sampleSpec(o.name?.trim() || "My store", o);
  const id = newId("sf");
  let slug = "";
  const name = o.name?.trim() || gen.spec.name;
  gen.spec.name = name;
  // someone else can take the address between looking and saving; then the next free one is used
  for (let made = false; !made;) {
    slug = await uniqueSlug(name);
    made = !!(await q1("INSERT INTO storefronts (id,slug,name,owner_id,spec,pending,status) VALUES ($1,$2,$3,$4,$5,$6,'live') ON CONFLICT (slug) DO NOTHING RETURNING id",
      [id, slug, name, account.id, JSON.stringify(gen.spec), JSON.stringify({ products: gen.products, collections: gen.collections })]));
  }
  await addVersion(id, gen.spec, "First design", "published");
  await q("INSERT INTO chat_messages (id,storefront_id,role,content) VALUES ($1,$2,'user',$3),($4,$2,'assistant',$5)", [newId("msg"), id, brief || `Create ${name}`, newId("msg"), gen.message]);
  if (o.store) await linkStorefront(scope, account, await q1("SELECT * FROM storefronts WHERE id=$1", [id]), o.store, o.sales_channel_id);
  return storefrontFor(account, slug);
}

export async function chat(scope: MedusaContainer, account: Account, f: any, message: string) {
  const history = await q("SELECT role,content FROM chat_messages WHERE storefront_id=$1 ORDER BY created_at", [f.id]);
  let gen: Generated;
  try { gen = await editStore(workingSpec(f), history, message, newSession()); } catch (e) { throw friendlyAi(e); }
  await saveDraft(f.id, gen.spec, message, f.rev);
  // products live in the store, not in the design, so they cannot wait for publish
  if (gen.products.length && f.store_slug) gen.message += ` ${gen.products.length === 1 ? "The new product is" : "The new products are"} already in your store.`;
  await q("INSERT INTO chat_messages (id,storefront_id,role,content) VALUES ($1,$2,'user',$3),($4,$2,'assistant',$5)", [newId("msg"), f.id, message, newId("msg"), gen.message]);
  if (gen.products.length || gen.collections.length) {
    if (f.store_slug) await addCatalog(scope, f.store_slug, f.sales_channel_id, gen.products, gen.collections);
    else {
      const p = f.pending ?? { products: [], collections: [] };
      await q("UPDATE storefronts SET pending=$2 WHERE id=$1", [f.id, JSON.stringify({ products: [...(p.products ?? []), ...gen.products], collections: [...(p.collections ?? []), ...gen.collections] })]);
    }
  }
  return gen.message;
}

// AI on one part of the design. Returns what to open next in the editor.
export async function write(f: any, o: { section?: string; page?: string; kind?: string; request: string }) {
  const spec = workingSpec(f);
  // where the section lives: a content page, or the home page
  const page = o.page ? spec.pages.find((p) => p.slug === o.page) : undefined;
  if (o.page && !page) throw new UserError("That page doesn't exist anymore.", 404);
  const list = page ? page.sections : spec.sections;
  try {
    if (o.kind === "page") {
      const { message, page: made } = await writePage(spec, o.request);
      let slug = made.slug;
      for (let i = 2; spec.pages.some((p) => p.slug === slug); i++) slug = `${made.slug.slice(0, 36)}-${i}`;
      const next = normalizeSpec({ ...spec, pages: [...spec.pages, { ...made, slug }] }, spec);
      await saveDraft(f.id, next, `New page: ${made.title}`, f.rev);
      return { message, page: slug };
    }
    const at = list.findIndex((s) => s.id === o.section);
    if (o.section && at < 0) throw new UserError("That section doesn't exist anymore.", 404);
    const { message, section } = await writeSection(spec, o.request, list[at]);
    const taken = new Set([...spec.sections, ...spec.pages.flatMap((p) => p.sections)].map((s) => s.id));
    let id = section.id;
    if (at < 0) for (let i = 1; taken.has(id); i++) id = `a${i}`;
    const nextList = at < 0 ? [...list, { ...section, id }] : list.map((s, i) => (i === at ? section : s));
    const next = page ? { ...spec, pages: spec.pages.map((p) => (p === page ? { ...p, sections: nextList } : p)) } : { ...spec, sections: nextList };
    await saveDraft(f.id, normalizeSpec(next, spec), o.request, f.rev);
    return { message, section: id };
  } catch (e) { throw e instanceof UserError ? e : friendlyAi(e); }
}
