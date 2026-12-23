import { z } from "zod";
import { FONTS, LAYOUTS, SCALES, SECTIONS, TONES, pickVariant, presetById, type LayoutKey } from "./catalog";

const hex = (d: string) => z.string().regex(/^#[0-9a-fA-F]{6}$/).catch(d);
const str = (d = "") => z.string().catch(d);
const ICONS = ["truck", "shield", "heart", "star", "refresh", "leaf", "gift", "clock"] as const;
const art = z.enum(["gradient", "pattern", "solid"]).catch("gradient");
// Image addresses end up in src attributes: web addresses only.
const url = z.string().regex(/^https?:\/\/[^\s"'<>()\\]+$/).max(600).catch("");
const oneOf = <T extends readonly [string, ...string[]]>(list: T, d: T[number]) => z.enum(list as unknown as [string, ...string[]]).catch(d);

const Hero = z.object({ type: z.literal("hero"), headline: str("Welcome"), subheadline: str(), eyebrow: str(), ctaLabel: str("Shop now"), ctaHref: str("/products"), style: art, image: url });
const Products = z.object({
  type: z.literal("products"), title: str("Our products"), subtitle: str(),
  columns: z.union([z.literal(2), z.literal(3), z.literal(4), z.literal(5)]).catch(3), limit: z.number().int().min(1).max(24).catch(8),
  collection: str(), // optional collection name to show only that collection
  card: str(), // optional card layout for this list only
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
const Divider = z.object({ type: z.literal("divider"), size: oneOf(["s", "m", "l"], "m") });

export const Section = z.discriminatedUnion("type", [Slideshow, Video, MapSec, Countdown, Divider, Hero, Products, Featured, Collections, Features, ImageText, Testimonials, Stats, Gallery, Logos, Banner, Faq, TextSec, Newsletter, Contact]);
export type Section = z.infer<typeof Section> & { id: string; variant: string; tone: string; hidden?: boolean; show?: "desktop" | "mobile"; anim?: "fade" | "up" | "zoom" };

export const Theme = z.object({
  preset: str(),
  primary: hex("#111827"), accent: hex("#f59e0b"), background: hex("#ffffff"), text: hex("#111827"),
  headingFont: oneOf(FONTS, "system"), bodyFont: oneOf(FONTS, "system"),
  radius: oneOf(SCALES.radius, "md"), shadow: oneOf(SCALES.shadow, "soft"), border: oneOf(SCALES.border, "thin"),
  density: oneOf(SCALES.density, "normal"), width: oneOf(SCALES.width, "normal"), size: oneOf(SCALES.size, "normal"),
});
export type Theme = z.infer<typeof Theme>;

// ---------- micro styles: any CSS property on any component, part or section ----------
export type Decls = Record<string, string>;
export type Style = { base?: Decls; hover?: Decls; mobile?: Decls };
const TARGET = /^(page|header|announcement|footer|shop|cart|button|heading|productCard|productList|productPage|input|section:[a-z0-9]{1,12})(\.[a-z]{1,12})?$/;
export function safeValue(v: unknown): string | null {
  const s = typeof v === "number" ? String(v) : typeof v === "string" ? v.trim() : "";
  if (!s || s.length > 600 || /[;{}<>\\@]|\/\*|expression\s*\(|javascript:/i.test(s)) return null;
  // pictures: quoted https addresses, or our own uploads on a developer machine
  const rest = s.replace(/url\("(https:\/\/[^"()\s]+|http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\/public\/media\/[a-z0-9_-]+)"\)/gi, "");
  return /url\s*\(|image-set|src\s*\(/i.test(rest) ? null : s;
}
function decls(raw: unknown): Decls | undefined {
  if (!raw || typeof raw !== "object") return;
  const out: Decls = {};
  for (const [k, v] of Object.entries(raw).slice(0, 60)) {
    const value = safeValue(v);
    if (/^-{0,2}[a-z][a-z0-9-]{1,40}$/.test(k) && k !== "behavior" && value) out[k] = value;
  }
  return Object.keys(out).length ? out : undefined;
}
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
  layout: Record<LayoutKey, string>; styles: Record<string, Style>; labels: Record<string, string>;
  nav: { label: string; href: string }[];
  site: Site;
  sections: Section[]; pages: { slug: string; title: string; description: string; sections: Section[] }[];
  footer: { text: string; columns: { title: string; links: { label: string; href: string }[] }[] };
};

// Words on the storefront that are not tied to a section. The CMS can change any of them.
export const LABELS: Record<string, string> = {
  shopTitle: "Shop", collectionsTitle: "Collections", searchTitle: "Search", cartTitle: "Your cart", viewAll: "View all", addToCart: "Add to cart",
  soldOut: "Sold out", related: "You may also like", details: "Details", shipping: "Shipping", shippingText: "Orders ship within 2 business days.",
  returns: "Returns", returnsText: "Not right for you? Contact us about a return.", footerNote: "Secure checkout", view: "View",
};
function labelsOf(raw: unknown) {
  const o = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  return Object.fromEntries(Object.entries(LABELS).map(([k, d]) => [k, typeof o[k] === "string" && (o[k] as string).trim() ? (o[k] as string).slice(0, 300) : d]));
}

function sectionsOf(list: unknown[], seen: Set<string>): Section[] {
  const out: Section[] = [];
  for (const raw of list.slice(0, 30)) {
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
      ...((o.show === "desktop" || o.show === "mobile") && { show: o.show }), ...((o.anim === "fade" || o.anim === "up" || o.anim === "zoom") && { anim: o.anim }),
    });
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
  const seen = new Set<string>();
  const sections = sectionsOf(base.sections, seen);
  if (!sections.length) throw new Error("The design had no valid sections");
  const pages: Spec["pages"] = [];
  for (const p of Array.isArray(o.pages) ? o.pages.slice(0, 30) : previous?.pages ?? []) {
    const pr = Page.safeParse(p);
    if (!pr.success || pages.some((x) => x.slug === pr.data.slug)) continue;
    pages.push({ slug: pr.data.slug, title: pr.data.title || pr.data.slug, description: pr.data.description, sections: sectionsOf(pr.data.sections, seen) });
  }
  const chosen = { ...previous?.layout, ...OLD_TEMPLATE[o.theme?.template], ...(o.layout ?? {}) } as Record<string, unknown>;
  const layout = Object.fromEntries(Object.entries(LAYOUTS).map(([k, c]) => [k, c.variants.some((x) => x[0] === chosen[k]) ? chosen[k] : c.variants[0][0]])) as Spec["layout"];
  return {
    name: base.name, tagline: base.tagline, announcement: base.announcement, theme: base.theme, brand: base.brand, layout,
    styles: normalizeStyles(o.styles ?? previous?.styles), labels: labelsOf(o.labels ?? previous?.labels),
    nav: base.nav, sections, pages, footer: base.footer, site: Site.parse(o.site ?? previous?.site ?? {}),
  };
}

// New layouts for the whole site or one component. Words, pages, colors and custom styles stay as they are.
export function shuffle(spec: Spec, what: string, rand: () => number = Math.random): Spec {
  const preset = presetById(spec.theme.preset);
  const layout = { ...spec.layout };
  for (const [k, c] of Object.entries(LAYOUTS)) if (what === "all" || what === k) layout[k as LayoutKey] = pickVariant(preset, k, c.variants, rand);
  const re = (s: Section): Section => (what === "all" || what === s.id ? { ...s, variant: pickVariant(preset, s.type, SECTIONS[s.type].variants, rand) } : s);
  return { ...spec, layout, sections: spec.sections.map(re), pages: spec.pages.map((p) => ({ ...p, sections: p.sections.map(re) })) };
}

// A ready-made style: colors, type and shape. Layouts move only when asked, and then the same way every time.
export function applyPreset(spec: Spec, id: string, withLayouts = false): Spec {
  const preset = presetById(id);
  if (!preset) return spec;
  const next = { ...spec, theme: Theme.parse({ ...spec.theme, ...preset.theme, preset: preset.id }) };
  if (!withLayouts) return next;
  const own = (key: string, variants: [string, string][], now: string) => preset.pools[key as LayoutKey]?.find((x) => variants.some((v) => v[0] === x)) ?? now;
  const re = (s: Section) => ({ ...s, variant: own(s.type, SECTIONS[s.type].variants, s.variant) });
  return {
    ...next, layout: Object.fromEntries(Object.entries(LAYOUTS).map(([k, c]) => [k, own(k, c.variants, spec.layout[k as LayoutKey])])) as Spec["layout"],
    sections: next.sections.map(re), pages: next.pages.map((p) => ({ ...p, sections: p.sections.map(re) })),
  };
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

const SECTIONS_GUIDE = `Section types (use "type" exactly). Every section may have "tone": "page"|"surface"|"primary"|"accent"|"inverse" (its background; vary them for rhythm, mostly "page").
 {"type":"hero","headline","subheadline","eyebrow","ctaLabel","ctaHref","style":"gradient"|"pattern"|"solid"}
 {"type":"products","title","subtitle","columns":2|3|4|5,"limit":number,"collection":"" or a collection name}
 {"type":"featured","title","product": a product name or "" for the newest}   (one product with an add to cart button; good for hero products)
 {"type":"collections","title","subtitle"}
 {"type":"features","title","items":[{"icon":"truck"|"shield"|"heart"|"star"|"refresh"|"leaf"|"gift"|"clock","title","text"}]}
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
Any section may have "show": "desktop" or "mobile" to appear only there, and "anim": "fade"|"up"|"zoom".
Link values (href, ctaHref): "/products", "/collections", "collection:<Collection name>", "/search", "/pages/<slug of a page you return>".`;

export const DESIGN_GUIDE = `Return the design as:
{
  "message": short friendly summary,
  "spec": {
    "name", "tagline", "announcement" ("" for none; short top bar message),
    "theme": {"preset": the art direction id you chose, optionally "primary","accent","background","text" as "#rrggbb" to adapt its palette to the brand (text must contrast strongly with background)},
    "nav": 3 to 6 header links [{"label","href"}],
    "sections": 6 to 10 home page sections in a pleasing order (hero first; include products; pick the others that suit this business),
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
- spec.theme: headingFont/bodyFont one of ${FONTS.join(", ")}; ${Object.entries(SCALES).map(([k, l]) => `${k} ${l.join("|")}`).join("; ")}.
- spec.styles: fine styling with any CSS property. {"<target>":{"base":{"css-property":"value"},"hover":{},"mobile":{}}}. Targets: page, announcement, shop, cart, header(.logo|.menu|.tools), footer(.logo|.title|.links), button, heading(.title|.text), productCard(.media|.title|.price|.tag|.badge|.cta), productList, productPage(.media|.title|.price|.desc|.more), input, section:<section id>(.title|.text). Use var(--primary), var(--accent), var(--bg), var(--text), var(--surface), var(--line), var(--radius), var(--shadow) so the design stays consistent. Whenever you set a background, set a clearly readable color too.
- spec.labels: fixed words on the site: ${Object.keys(LABELS).join(", ")}.
- spec.site: seoTitle, seoDescription, social{instagram,facebook,x,youtube,tiktok,pinterest,linkedin} (links), whatsapp (number), backToTop, popup{on,title,text,button}, cookie{on,text}. Never invent links or numbers.
- spec.pages may be added, changed or removed.`;
