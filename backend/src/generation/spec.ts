import { z } from "zod";
import { CUSTOM_ID, normalizeCustom, readFieldsFrom, type Custom } from "./custom";
import { decls, type Decls } from "./declarations";
import { FONTS, ICONS, LANGUAGES, LAYOUTS, OPTIONS, SCALES, SECTIONS, SECTION_OPTIONS, START, TONES, pickVariant, presetById, templateById, type LayoutKey } from "./catalog";

const hex = (d: string) => z.string().regex(/^#[0-9a-fA-F]{6}$/).catch(d);
const str = (d = "") => z.string().catch(d);
const art = z.enum(["gradient", "pattern", "solid"]).catch("gradient");
// Image addresses end up in src attributes: web addresses only.
const url = z.string().regex(/^https?:\/\/[^\s"'<>()\\]+$/).max(600).catch("");
const oneOf = <T extends readonly [string, ...string[]]>(list: T, d: T[number]) => z.enum(list as unknown as [string, ...string[]]).catch(d);

const Hero = z.object({ type: z.literal("hero"), headline: str("Welcome"), subheadline: str(), eyebrow: str(), ctaLabel: str("Shop now"), ctaHref: str("/products"), ctaLabel2: str(), ctaHref2: str("/collections"), style: art, image: url });
const Products = z.object({
  type: z.literal("products"), title: str("Our products"), subtitle: str(),
  columns: z.union([z.literal(2), z.literal(3), z.literal(4), z.literal(5)]).catch(3), limit: z.number().int().min(1).max(24).catch(8),
  collection: str(), // optional collection name to show only that collection
  card: str(), // optional card layout for this list only
  sort: oneOf(["new", "price-asc", "price-desc", "name"], "new"), hideSoldOut: z.boolean().catch(false),
});
const Featured = z.object({ type: z.literal("featured"), title: str("Featured"), product: str(), image: url }); // product name; empty = newest
const Collections = z.object({ type: z.literal("collections"), title: str("Shop by collection"), subtitle: str() });
const Features = z.object({
  type: z.literal("features"), title: str(), subtitle: str(),
  items: z.array(z.object({ icon: z.enum(ICONS).catch("star"), title: str(), text: str() })).min(1).max(8),
});
const ImageText = z.object({ type: z.literal("imagetext"), title: str(), body: str(), ctaLabel: str(), ctaHref: str("/products"), style: art, image: url });
const Testimonials = z.object({ type: z.literal("testimonials"), title: str(), subtitle: str(), items: z.array(z.object({ quote: str(), name: str(), role: str() })).min(1).max(8) });
const Stats = z.object({ type: z.literal("stats"), title: str(), items: z.array(z.object({ value: str(), label: str() })).min(1).max(6) });
const Gallery = z.object({ type: z.literal("gallery"), title: str(), subtitle: str(), items: z.array(z.object({ image: url, caption: str() })).min(1).max(12) });
const Logos = z.object({ type: z.literal("logos"), title: str(), items: z.array(z.object({ name: str(), image: url })).min(1).max(12) });
const Banner = z.object({ type: z.literal("banner"), text: str(), ctaLabel: str(), ctaHref: str("/products"), image: url });
const Faq = z.object({ type: z.literal("faq"), title: str("Questions"), items: z.array(z.object({ q: str(), a: str() })).min(1).max(20) });
const TextSec = z.object({ type: z.literal("text"), title: str(), body: str() });
const Newsletter = z.object({ type: z.literal("newsletter"), title: str("Stay in the loop"), text: str(), buttonLabel: str("Subscribe"), image: url });
const Contact = z.object({ type: z.literal("contact"), title: str("Get in touch"), text: str(), email: str(), phone: str(), address: str(), hours: str() });

const Slideshow = z.object({ type: z.literal("slideshow"), items: z.array(z.object({ image: url, headline: str(), text: str(), ctaLabel: str(), ctaHref: str("/products") })).min(1).max(8) });
const Video = z.object({ type: z.literal("video"), title: str(), text: str(), video: url }); // YouTube, Vimeo or a video file
const MapSec = z.object({ type: z.literal("map"), title: str("Find us"), text: str(), address: str() });
const Countdown = z.object({ type: z.literal("countdown"), title: str("Offer ends soon"), text: str(), end: z.string().regex(/^\d{4}-\d\d-\d\dT\d\d:\d\d$/).catch(""), ctaLabel: str(), ctaHref: str("/products") });
const Steps = z.object({ type: z.literal("steps"), title: str("How it works"), subtitle: str(), items: z.array(z.object({ icon: z.enum(ICONS).catch("star"), title: str(), text: str() })).min(1).max(8) });
const Timeline = z.object({ type: z.literal("timeline"), title: str(), subtitle: str(), items: z.array(z.object({ date: str(), title: str(), text: str() })).min(1).max(12) });
const Team = z.object({ type: z.literal("team"), title: str(), subtitle: str(), items: z.array(z.object({ image: url, name: str(), role: str(), text: str() })).min(1).max(12) });
const Pricing = z.object({ type: z.literal("pricing"), title: str(), subtitle: str(), items: z.array(z.object({ name: str(), price: str(), note: str(), list: str(), ctaLabel: str(), ctaHref: str("/products"), best: z.boolean().catch(false) })).min(1).max(8) });
const Table = z.object({ type: z.literal("table"), title: str(), text: str(), rows: str() }); // one row per line, cells split by "|", first line is the header
const Tabs = z.object({ type: z.literal("tabs"), title: str(), subtitle: str(), items: z.array(z.object({ title: str(), text: str(), image: url })).min(1).max(8) });
const BeforeAfter = z.object({ type: z.literal("beforeafter"), title: str(), text: str(), before: url, after: url, beforeLabel: str("Before"), afterLabel: str("After") });
const Ticker = z.object({ type: z.literal("ticker"), items: z.array(z.object({ text: str() })).min(1).max(12) });
const Quote = z.object({ type: z.literal("quote"), text: str(), name: str(), role: str(), image: url });
const Lookbook = z.object({ type: z.literal("lookbook"), title: str(), text: str(), image: url, items: z.array(z.object({ product: str() })).min(1).max(8) }); // product names; empty = newest
const Promos = z.object({ type: z.literal("promos"), title: str(), subtitle: str(), items: z.array(z.object({ image: url, title: str(), text: str(), ctaLabel: str(), ctaHref: str("/products") })).min(1).max(8) });
const Locations = z.object({ type: z.literal("locations"), title: str(), subtitle: str(), items: z.array(z.object({ name: str(), address: str(), hours: str(), phone: str() })).min(1).max(12) });
const Divider = z.object({ type: z.literal("divider"), size: oneOf(["s", "m", "l"], "m") });

export const Section = z.discriminatedUnion("type", [Steps, Timeline, Team, Pricing, Table, Tabs, BeforeAfter, Ticker, Quote, Lookbook, Promos, Locations, Slideshow, Video, MapSec, Countdown, Divider, Hero, Products, Featured, Collections, Features, ImageText, Testimonials, Stats, Gallery, Logos, Banner, Faq, TextSec, Newsletter, Contact]);
export type Section = z.infer<typeof Section> & { id: string; variant: string; tone: string; hidden?: boolean; anchor?: string; from?: string; until?: string; mine?: string } & { [K in keyof typeof SECTION_OPTIONS]?: string };

export const Theme = z.object({
  preset: str(),
  surface: z.string().regex(/^#[0-9a-fA-F]{6}$/).catch(""), // tinted areas; empty = mixed from page and text
  primary: hex("#111827"), accent: hex("#f59e0b"), background: hex("#ffffff"), text: hex("#111827"),
  headingFont: oneOf(FONTS, "system"), bodyFont: oneOf(FONTS, "system"),
  radius: oneOf(SCALES.radius, "md"), shadow: oneOf(SCALES.shadow, "soft"), border: oneOf(SCALES.border, "thin"),
  density: oneOf(SCALES.density, "normal"), width: oneOf(SCALES.width, "normal"), size: oneOf(SCALES.size, "normal"),
  weight: oneOf(SCALES.weight, "bold"), letters: oneOf(SCALES.letters, "normal"), capitals: oneOf(SCALES.capitals, "none"), texture: oneOf(SCALES.texture, "none"), pictures: oneOf(SCALES.pictures, "natural"), motion: oneOf(SCALES.motion, "normal"),
});
export type Theme = z.infer<typeof Theme>;

export { safeValue, type Decls } from "./declarations";

// ---------- micro styles: any CSS property on any component, part or section ----------
export type Style = { base?: Decls; hover?: Decls; mobile?: Decls };
const TARGET = /^(page|header|announcement|footer|shop|cart|button|heading|productCard|productList|productPage|input|section:[a-z0-9]{1,12})(\.[a-z]{1,12})?$/;
export function normalizeStyles(raw: unknown): Record<string, Style> {
  const out: Record<string, Style> = {};
  if (!raw || typeof raw !== "object") return out;
  for (const [target, v] of Object.entries(raw).slice(0, 120)) {
    if (!TARGET.test(target) || !v || typeof v !== "object") continue;
    const s = v as Style, clean: Style = {};
    for (const k of ["base", "hover", "mobile"] as const) { const d = decls(s[k]); if (d) clean[k] = d; }
    if (Object.keys(clean).length) out[target] = clean;
  }
  return out;
}

const Link = z.object({ label: str(), href: str("/") });
const Page = z.object({ slug: z.string().regex(/^[a-z0-9-]{2,40}$/), title: str(), description: str(), sections: z.array(z.unknown()) });

const text = z.string().max(600).catch("");
const flag = z.boolean().catch(false);
const NETWORKS = ["instagram", "facebook", "x", "youtube", "tiktok", "pinterest", "linkedin"] as const;
// Things every website has that are not a section: search results, social links, popups, tracking.
export const Site = z.object({
  lang: z.string().refine((x) => LANGUAGES.some((l) => l[0] === x)).catch("en"),
  seoTitle: text, seoDescription: text, shareImage: url, favicon: url,
  social: z.object(Object.fromEntries(NETWORKS.map((n) => [n, url])) as Record<(typeof NETWORKS)[number], typeof url>).catch({ instagram: "", facebook: "", x: "", youtube: "", tiktok: "", pinterest: "", linkedin: "" }),
  whatsapp: z.string().regex(/^\+?[0-9 ]{6,20}$/).catch(""), backToTop: flag, announcementHref: text,
  popup: z.object({ on: flag, title: text, text, image: url, button: text }).catch({ on: false, title: "", text: "", image: "", button: "" }),
  cookie: z.object({ on: flag, text }).catch({ on: false, text: "" }),
  // ids go into script tags, so only their exact shapes are kept
  gaId: z.string().regex(/^G-[A-Z0-9]{4,20}$/).catch(""), pixelId: z.string().regex(/^[0-9]{6,20}$/).catch(""),
});
export type Site = z.infer<typeof Site>;

const SpecShape = z.object({
  name: str("My Store"), tagline: str(), announcement: str(), theme: Theme,
  brand: z.object({ logo: url, logoHeight: z.coerce.number().int().min(16).max(96).catch(32), showName: z.boolean().catch(false) }).catch({ logo: "", logoHeight: 32, showName: false }),
  nav: z.array(Link).max(9).catch([]),
  sections: z.array(z.unknown()),
  footer: z.object({
    text: str(),
    columns: z.array(z.object({ title: str(), links: z.array(Link).max(10).catch([]) })).max(5).catch([]),
  }).catch({ text: "", columns: [] }),
});

export type Spec = {
  name: string; tagline: string; announcement: string; theme: Theme; brand: { logo: string; logoHeight: number; showName: boolean };
  layout: Record<LayoutKey, string>; styles: Record<string, Style>; labels: Record<string, string>; options: Record<string, string>;
  nav: { label: string; href: string }[];
  site: Site;
  sections: Section[]; pages: { slug: string; title: string; description: string; sections: Section[] }[];
  footer: { text: string; columns: { title: string; links: { label: string; href: string }[] }[] };
  mine: Partial<Record<LayoutKey, string>>; custom: Record<string, Custom>; // layouts made on request: which component uses which, and a copy of each one in use
};

// Words on the storefront that are not tied to a section. The CMS can change any of them.
export const LABELS: Record<string, string> = {
  shopTitle: "Shop", collectionsTitle: "Collections", searchTitle: "Search", cartTitle: "Your cart", viewAll: "View all", addToCart: "Add to cart",
  soldOut: "Sold out", related: "You may also like", details: "Details", shipping: "Shipping", shippingText: "Orders ship within 2 business days.",
  returns: "Returns", returnsText: "Not right for you? Contact us about a return.", footerNote: "Secure checkout", view: "View", newBadge: "New", directions: "Get directions",
};
function labelsOf(raw: unknown) {
  const o = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  return Object.fromEntries(Object.entries(LABELS).map(([k, d]) => [k, typeof o[k] === "string" && (o[k] as string).trim() ? (o[k] as string).slice(0, 300) : d]));
}

// What a new section holds, with every field present so the editor can show it.
export const starts = () => Object.fromEntries(Object.entries(START).map(([type, { about, content }]) => {
  const { id: _i, type: _t, variant: _v, tone: _n, ...full } = normalizeSpec({ sections: [{ ...content, type }] }).sections[0] as unknown as Record<string, unknown>;
  return [type, { about, content: full }];
}));

// Component switches that differ from their default.
function optionsOf(raw: unknown): Record<string, string> {
  const o = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  return Object.fromEntries(Object.values(OPTIONS).flat().flatMap(({ key, choices }) => (choices.slice(1).some((c) => c[0] === o[key]) ? [[key, o[key] as string]] : [])));
}
const DAY = /^\d{4}-\d\d-\d\d$/;
function sectionExtras(o: Record<string, unknown>) {
  const out: Record<string, string> = {};
  for (const [k, { choices }] of Object.entries(SECTION_OPTIONS)) if (o[k] && choices.some((c) => c[0] === o[k])) out[k] = o[k] as string;
  if (typeof o.anchor === "string" && /^[a-z][a-z0-9-]{0,30}$/.test(o.anchor)) out.anchor = o.anchor;
  for (const k of ["from", "until"]) if (typeof o[k] === "string" && DAY.test(o[k] as string)) out[k] = o[k] as string;
  return out;
}

function sectionsOf(list: unknown[], seen: Set<string>, custom: Record<string, Custom>): Section[] {
  const out: Section[] = [];
  for (const raw of list.slice(0, 40)) {
    const r = Section.safeParse(raw);
    if (!r.success) continue;
    const o = raw as Record<string, unknown>;
    const has = (id: unknown) => typeof id === "string" && SECTIONS[r.data.type].variants.some((x) => x[0] === id);
    // older designs said "layout" (banner) or "side" (image and text)
    const variant = [o.variant, o.layout, o.side].find(has) as string | undefined;
    let id = typeof o.id === "string" && /^[a-z0-9]{1,12}$/.test(o.id) && !seen.has(o.id) ? o.id : "";
    for (let i = 1; !id; i++) if (!seen.has(`s${i}`)) id = `s${i}`;
    seen.add(id);
    out.push({
      ...r.data, id, variant: variant ?? SECTIONS[r.data.type].variants[0][0], tone: TONES.includes(o.tone as never) ? (o.tone as string) : "page", ...(o.hidden === true && { hidden: true }),
      ...sectionExtras(o), ...(typeof o.mine === "string" && custom[o.mine]?.of === r.data.type && { mine: o.mine }),
    } as Section);
  }
  return out;
}

// Older designs had three templates and four fonts.
const OLD_FONT: Record<string, string> = { sans: "system", serif: "serif", mono: "mono", display: "Poppins" };
const OLD_TEMPLATE: Record<string, Partial<Record<LayoutKey, string>>> = { bold: { button: "brutal", card: "framed" }, boutique: { header: "centered", heading: "center", card: "centered" }, minimal: {} };

// Lenient: bad parts are dropped, bad values fall back; throws only when nothing usable is left.
export function normalizeSpec(raw: unknown, previous?: Partial<Spec>): Spec {
  const o = (raw && typeof raw === "object" ? raw : {}) as Record<string, any>;
  const t = { ...(o.theme ?? {}) };
  if (t.font && !t.bodyFont) t.bodyFont = t.headingFont = OLD_FONT[t.font];
  const base = SpecShape.parse({ ...o, theme: t, brand: o.brand ?? previous?.brand, sections: Array.isArray(o.sections) ? o.sections : [] });
  const all: Record<string, Custom> = {};
  for (const [id, raw] of Object.entries(o.custom ?? previous?.custom ?? {}).slice(0, 80)) { const c = CUSTOM_ID.test(id) && normalizeCustom(raw); if (c) all[id] = c; }
  const seen = new Set<string>();
  const sections = sectionsOf(base.sections, seen, all);
  if (!sections.length) throw new Error("The design had no valid sections");
  const pages: Spec["pages"] = [];
  for (const p of Array.isArray(o.pages) ? o.pages.slice(0, 40) : previous?.pages ?? []) {
    const pr = Page.safeParse(p);
    if (!pr.success || pages.some((x) => x.slug === pr.data.slug)) continue;
    pages.push({ slug: pr.data.slug, title: pr.data.title || pr.data.slug, description: pr.data.description, sections: sectionsOf(pr.data.sections, seen, all) });
  }
  const chosen = { ...previous?.layout, ...OLD_TEMPLATE[o.theme?.template], ...(o.layout ?? {}) } as Record<string, unknown>;
  const layout = Object.fromEntries(Object.entries(LAYOUTS).map(([k, c]) => [k, c.variants.some((x) => x[0] === chosen[k]) ? chosen[k] : c.variants[0][0]])) as Spec["layout"];
  const mine = Object.fromEntries(Object.entries(o.mine ?? previous?.mine ?? {}).filter(([k, id]) => k in LAYOUTS && all[id as string]?.of === k)) as Spec["mine"];
  const inUse = new Set([...Object.values(mine), ...[...sections, ...pages.flatMap((p) => p.sections)].map((x) => x.mine)]);
  return {
    mine, custom: Object.fromEntries(Object.entries(all).filter(([id]) => inUse.has(id))),
    name: base.name, tagline: base.tagline, announcement: base.announcement, theme: base.theme, brand: base.brand, layout,
    styles: normalizeStyles(o.styles ?? previous?.styles), labels: labelsOf(o.labels ?? previous?.labels), options: optionsOf(o.options ?? previous?.options),
    nav: base.nav, sections, pages, footer: base.footer, site: Site.parse(o.site ?? previous?.site ?? {}),
  };
}

const letGo = ({ mine: _, ...s }: Section) => s as Section; // a built-in layout takes over from one made on request
// New layouts for the whole site or one component. Words, pages, colors and custom styles stay as they are.
export function shuffle(spec: Spec, what: string, rand: () => number = Math.random): Spec {
  const preset = presetById(spec.theme.preset);
  const layout = { ...spec.layout };
  for (const [k, c] of Object.entries(LAYOUTS)) if (what === "all" || what === k) layout[k as LayoutKey] = pickVariant(preset, k, c.variants, rand);
  const re = (s: Section): Section => (what === "all" || what === s.id ? { ...letGo(s), variant: pickVariant(preset, s.type, SECTIONS[s.type].variants, rand) } : s);
  return { ...spec, layout, mine: Object.fromEntries(Object.entries(spec.mine).filter(([k]) => what !== "all" && k !== what)), sections: spec.sections.map(re), pages: spec.pages.map((p) => ({ ...p, sections: p.sections.map(re) })) };
}

// A ready-made style: colors, type and shape. Layouts move only when asked, and then the same way every time.
export function applyPreset(spec: Spec, id: string, withLayouts = false): Spec {
  const preset = presetById(id);
  if (!preset) return spec;
  const next = { ...spec, theme: Theme.parse({ ...spec.theme, ...preset.theme, preset: preset.id }) };
  if (!withLayouts) return next;
  const own = (key: string, variants: [string, string][], now: string) => preset.pools[key as LayoutKey]?.find((x) => variants.some((v) => v[0] === x)) ?? now;
  const re = (s: Section) => ({ ...letGo(s), variant: own(s.type, SECTIONS[s.type].variants, s.variant) });
  return {
    ...next, mine: {}, layout: Object.fromEntries(Object.entries(LAYOUTS).map(([k, c]) => [k, own(k, c.variants, spec.layout[k as LayoutKey])])) as Spec["layout"],
    sections: next.sections.map(re), pages: next.pages.map((p) => ({ ...p, sections: p.sections.map(re) })),
  };
}

// A whole-site template. The merchant's own words stay: a section they already have is reused in the template's layout,
// missing ones start with sample text, and sections the template does not use are kept but hidden.
export function applyTemplate(spec: Spec, id: string): Spec {
  const tpl = templateById(id);
  if (!tpl) return spec;
  const left = [...spec.sections];
  const taken = new Set([...spec.sections, ...spec.pages.flatMap((p) => p.sections)].map((s) => s.id));
  let n = 0;
  const fresh = () => { let k = ""; do k = `t${++n}`; while (taken.has(k)); taken.add(k); return k; };
  const sections = tpl.home.map((slot) => {
    const i = left.findIndex((s) => s.type === slot.type);
    const own = i >= 0 ? left.splice(i, 1)[0] : { ...START[slot.type].content, type: slot.type, id: fresh() };
    const { hidden: _, mine: _m, ...rest } = own as Section;
    return { ...rest, variant: slot.variant, tone: slot.tone };
  });
  return normalizeSpec({ ...applyPreset(spec, tpl.preset, true), sections: [...sections, ...left.map((s) => ({ ...s, hidden: true }))].slice(0, 40) }, spec);
}

export const ProductInput = z.object({
  title: z.string().min(1), description: str(), price: z.coerce.number().positive().catch(19),
  hue: z.coerce.number().catch(200), stock: z.coerce.number().int().min(0).catch(25),
  collection: str(),
  options: z.array(z.object({ name: z.string(), values: z.array(z.string()).min(1) })).max(1).catch([]),
});
export type ProductInput = z.infer<typeof ProductInput>;

export function normalizeProducts(raw: unknown): ProductInput[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((p) => { const r = ProductInput.safeParse(p); return r.success ? [r.data] : []; }).slice(0, 14);
}

const SECTIONS_GUIDE = `Section types (use "type" exactly). Every section may have "tone": ${TONES.map((x) => `"${x}"`).join("|")} (its background; vary them for rhythm, mostly "page").
 {"type":"hero","headline","subheadline","eyebrow","ctaLabel","ctaHref","ctaLabel2" and "ctaHref2" (optional second button),"style":"gradient"|"pattern"|"solid"}
 {"type":"products","title","subtitle","columns":2|3|4|5,"limit":number,"collection":"" or a collection name,"sort":"new"|"price-asc"|"price-desc"|"name"}
 {"type":"featured","title","product": a product name or "" for the newest}   (one product with an add to cart button; good for hero products)
 {"type":"collections","title","subtitle"}
 {"type":"features","title","items":[{"icon": one of ${ICONS.join("|")},"title","text"}]}
 {"type":"imagetext","title","body","ctaLabel","ctaHref","style":"gradient"|"pattern"|"solid"}
 {"type":"testimonials","title","items":[{"quote","name","role"}]}
 {"type":"stats","items":[{"value":"12k+","label":"Happy customers"}]}
 {"type":"logos","title","items":[{"name"}]}   (press or partner names, only if the merchant mentions them)
 {"type":"banner","text","ctaLabel","ctaHref"}
 {"type":"faq","title","items":[{"q","a"}]}
 {"type":"text","title","body"}   (body may have several paragraphs separated by blank lines)
 {"type":"newsletter","title","text","buttonLabel"}
 {"type":"contact","title","text","email","phone","address","hours"}
 {"type":"slideshow","items":[{"headline","text","ctaLabel","ctaHref"}]}   (2 to 4 sliding banners)
 {"type":"video","title","text","video": a YouTube or Vimeo link the merchant gave}
 {"type":"map","title","text","address"}   (only with a real street address from the merchant)
 {"type":"countdown","title","text","end":"YYYY-MM-DDTHH:mm","ctaLabel","ctaHref"}   (only for a sale the merchant mentions)
 {"type":"divider","size":"s"|"m"|"l"}
 {"type":"steps","title","subtitle","items":[{"icon","title","text"}]}   (how it works, in order; 3 to 5)
 {"type":"timeline","title","subtitle","items":[{"date","title","text"}]}   (history; only dates the merchant gave)
 {"type":"team","title","subtitle","items":[{"name","role","text"}]}   (only people the merchant names)
 {"type":"pricing","title","subtitle","items":[{"name","price":"$20","note":"a month","list":"benefit one\\nbenefit two","ctaLabel","ctaHref","best":true|false}]}   (subscriptions, bundles or services; at most one best)
 {"type":"table","title","text","rows":"Size | Chest\\nS | 36\\nM | 38"}   (first line is the header; good for size charts, details and comparisons; the words yes and no become tick marks)
 {"type":"tabs","title","subtitle","items":[{"title","text"}]}   (materials, care, delivery ...)
 {"type":"beforeafter","title","text","beforeLabel","afterLabel"}   (only when results matter; the merchant adds the two pictures)
 {"type":"ticker","items":[{"text"}]}   (3 to 6 very short phrases that scroll by)
 {"type":"quote","text","name","role"}   (one strong sentence; leave name empty unless a real person said it)
 {"type":"lookbook","title","text","items":[{"product": exact product name}]}   (2 to 4 products worn or used together)
 {"type":"promos","title","subtitle","items":[{"title","text","ctaLabel","ctaHref"}]}   (2 to 4 tiles linking to collections or pages)
 {"type":"locations","title","subtitle","items":[{"name","address","hours","phone"}]}   (only real addresses from the merchant)
Any section may also have: ${Object.entries(SECTION_OPTIONS).map(([k, o]) => `"${k}": ${o.choices.slice(1).map((c) => `"${c[0]}"`).join("|")}`).join("; ")}; "from"/"until": "YYYY-MM-DD" to show it only between those days; "anchor": a short id that links can point to as "#id". Use these sparingly.
Link values (href, ctaHref): "/products", "/collections", "collection:<Collection name>", "/search", "/pages/<slug of a page you return>".`;

export const DESIGN_GUIDE = `Return the design as:
{
  "message": short friendly summary,
  "spec": {
    "name", "tagline", "announcement" ("" for none; short top bar message),
    "template": the id you chose,
    "theme": {optionally "primary","accent","background","text" as "#rrggbb" to adapt its palette to the brand (text must contrast strongly with background)},
    "nav": 3 to 6 header links [{"label","href"}],
    "sections": 7 to 11 home page sections in a pleasing order (follow the order given for your template; drop what does not suit this business, add what does; always include products),
    "footer": {"text","columns":[{"title","links":[{"label","href"}]}]}  (1 to 3 columns)
  },
  "collections": 3 to 4 collection names that organize the products,
  "products": 8 to 12 products, each {"title","description" (2 sentences),"price" (USD number),"hue" (0-360 image tint),"stock" (number),"collection" (one of the collection names),"options":[{"name":"Size","values":["S","M","L"]}] (optional, at most one option)}
}
${SECTIONS_GUIDE}`;

export const PAGES_GUIDE = `Return {"pages":[...]} with ONLY the pages this business actually needs (0 to 7). Typical slugs: about, contact, faq, shipping, returns, privacy, terms; you may add others such as "size-guide" or "our-process". A tiny or single-product shop may need no about or faq page. A shop that ships goods should have shipping, returns and privacy.
Each page: {"slug","title","sections":[...]} built from the section types below.
- about: 2 to 4 sections
- contact: one "contact" section with plausible email, phone, address, hours
- faq: one "faq" section with 6 to 8 real questions about this business
- shipping, returns, privacy, terms: one "text" section each with 4 to 6 short paragraphs of concrete policy. Match the business; do not invent legal claims beyond plain, standard terms.
${SECTIONS_GUIDE}`;

// What the model needs to know to change the look on request.
export const STYLE_GUIDE = `Look and layout (edit these only when the merchant asks about looks):
- spec.layout: ${Object.entries(LAYOUTS).map(([k, c]) => `"${k}" one of ${c.variants.map((x) => x[0]).join("|")}`).join("; ")}.
- section "variant": ${Object.entries(SECTIONS).map(([k, c]) => `${k}: ${c.variants.map((x) => x[0]).join("|")}`).join("; ")}.
- spec.theme: headingFont/bodyFont one of ${FONTS.join(", ")}; ${Object.entries(SCALES).map(([k, l]) => `${k} ${l.join("|")}`).join("; ")}; surface "#rrggbb" or "" (color of tinted areas).
- spec.styles: fine styling with any CSS property. {"<target>":{"base":{"css-property":"value"},"hover":{},"mobile":{}}}. Targets: page, announcement, shop, cart, header(.logo|.menu|.tools), footer(.logo|.title|.links), button, heading(.title|.text), productCard(.media|.title|.price|.tag|.badge|.cta), productList, productPage(.media|.title|.price|.desc|.more), input, section:<section id>(.title|.text). Use var(--primary), var(--accent), var(--bg), var(--text), var(--surface), var(--line), var(--radius), var(--shadow) so the design stays consistent. Whenever you set a background, set a clearly readable color too.
- spec.options: switches, only when asked: ${Object.values(OPTIONS).flat().map((o) => `"${o.key}": ${o.choices.map((c) => c[0]).join("|")}`).join("; ")}.
- spec.labels: fixed words on the site: ${Object.keys(LABELS).join(", ")}.
- spec.site: seoTitle, seoDescription, social{instagram,facebook,x,youtube,tiktok,pinterest,linkedin} (links), whatsapp (number), backToTop, popup{on,title,text,button}, cookie{on,text}. Never invent links or numbers.
- "mine" on a section or in spec.mine is a layout made for the merchant. Keep it, unless they ask for another layout of that part: then remove it and set "variant" or spec.layout.
- spec.pages may be added, changed or removed.`;

export const SECTION_GUIDE = SECTIONS_GUIDE;

// The names of what a merchant can fill in, for each kind of section.
readFieldsFrom(() => Object.fromEntries(Section.options.map((o) => {
  const shape = o.shape as Record<string, any>, items = shape.items?.element?.shape;
  return [shape.type.value ?? shape.type.values?.[0], { fields: Object.keys(shape).filter((k) => k !== "type" && k !== "items"), ...(items && { items: Object.keys(items) }) }];
})));
