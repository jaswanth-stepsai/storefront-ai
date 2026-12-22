import { z } from "zod";

const hex = (d: string) => z.string().regex(/^#[0-9a-fA-F]{6}$/).catch(d);
const str = (d = "") => z.string().catch(d);
const ICONS = ["truck", "shield", "heart", "star", "refresh", "leaf", "gift", "clock"] as const;
const art = z.enum(["gradient", "pattern", "solid"]).catch("gradient");

const Hero = z.object({
  type: z.literal("hero"), headline: str("Welcome"), subheadline: str(), ctaLabel: str("Shop now"),
  layout: z.enum(["centered", "split", "overlay"]).catch("centered"), style: art,
});
const Products = z.object({
  type: z.literal("products"), title: str("Our products"), subtitle: str(),
  columns: z.union([z.literal(2), z.literal(3), z.literal(4)]).catch(3), limit: z.number().int().min(1).max(24).catch(8),
  collection: str(), // optional collection name to show only that collection
});
const Collections = z.object({ type: z.literal("collections"), title: str("Shop by collection"), subtitle: str() });
const Features = z.object({
  type: z.literal("features"), title: str(),
  items: z.array(z.object({ icon: z.enum(ICONS).catch("star"), title: str(), text: str() })).min(1).max(6),
});
const ImageText = z.object({ type: z.literal("imagetext"), title: str(), body: str(), ctaLabel: str(), side: z.enum(["left", "right"]).catch("left"), style: art });
const Testimonials = z.object({
  type: z.literal("testimonials"), title: str(),
  items: z.array(z.object({ quote: str(), name: str(), role: str() })).min(1).max(4),
});
const Stats = z.object({ type: z.literal("stats"), items: z.array(z.object({ value: str(), label: str() })).min(2).max(4) });
const Banner = z.object({ type: z.literal("banner"), text: str(), ctaLabel: str() });
const Faq = z.object({ type: z.literal("faq"), title: str("Questions"), items: z.array(z.object({ q: str(), a: str() })).min(1).max(10) });
const TextSec = z.object({ type: z.literal("text"), title: str(), body: str() });
const Newsletter = z.object({ type: z.literal("newsletter"), title: str("Stay in the loop"), text: str(), buttonLabel: str("Subscribe") });
const Contact = z.object({ type: z.literal("contact"), title: str("Get in touch"), text: str(), email: str(), phone: str(), address: str(), hours: str() });

export const Section = z.discriminatedUnion("type", [Hero, Products, Collections, Features, ImageText, Testimonials, Stats, Banner, Faq, TextSec, Newsletter, Contact]);
export type Section = z.infer<typeof Section>;

export const Theme = z.object({
  template: z.enum(["minimal", "bold", "boutique"]).catch("minimal"),
  primary: hex("#111827"), accent: hex("#f59e0b"), background: hex("#ffffff"), text: hex("#111827"),
  font: z.enum(["sans", "serif", "mono", "display"]).catch("sans"),
  radius: z.enum(["none", "sm", "md", "lg", "full"]).catch("md"),
});
export type Theme = z.infer<typeof Theme>;

const Link = z.object({ label: str(), href: str("/") });
const Page = z.object({ slug: z.string().regex(/^[a-z0-9-]{2,40}$/), title: str(), sections: z.array(z.unknown()) });

const SpecShape = z.object({
  name: str("My Store"), tagline: str(), announcement: str(), theme: Theme,
  nav: z.array(Link).max(7).catch([]),
  sections: z.array(z.unknown()),
  pages: z.array(z.unknown()).catch([]),
  footer: z.object({
    text: str(),
    columns: z.array(z.object({ title: str(), links: z.array(Link).max(8).catch([]) })).max(4).catch([]),
  }).catch({ text: "", columns: [] }),
});

export type Spec = {
  name: string; tagline: string; announcement: string; theme: Theme; nav: { label: string; href: string }[];
  sections: Section[]; pages: { slug: string; title: string; sections: Section[] }[];
  footer: { text: string; columns: { title: string; links: { label: string; href: string }[] }[] };
};

function sectionsOf(list: unknown[]): Section[] {
  const out: Section[] = [];
  for (const s of list) { const r = Section.safeParse(s); if (r.success) out.push(r.data); }
  return out;
}

const TXT = (title: string, body: string) => ({ slug: "", title, sections: [{ type: "text" as const, title, body }] });
const DEFAULT_PAGES: Record<string, { title: string; body: string }> = {
  about: { title: "About us", body: "We are a small team that cares about what we make and who we make it for." },
  shipping: { title: "Shipping", body: "Orders ship within 2 business days. Standard delivery takes 3-5 days and express takes 1-2 days." },
  returns: { title: "Returns and refunds", body: "Not happy? Contact us within 30 days of delivery and we will make it right." },
  privacy: { title: "Privacy policy", body: "We only collect what we need to process your order and we never sell your data." },
  terms: { title: "Terms of service", body: "By using this store you agree to our terms of sale, shipping and returns policies." },
};

// Lenient: bad sections are dropped, bad colors fall back; throws only when nothing usable is left.
export function normalizeSpec(raw: unknown, previousPages?: Spec["pages"]): Spec {
  const o = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const base = SpecShape.parse({ ...o, theme: o.theme ?? {}, sections: Array.isArray(o.sections) ? o.sections : [] });
  const sections = sectionsOf(base.sections);
  if (!sections.length) throw new Error("The design had no valid sections");
  const pages: Spec["pages"] = [];
  const source = Array.isArray(o.pages) && o.pages.length ? base.pages : previousPages ?? [];
  for (const p of source) {
    const pr = Page.safeParse(p);
    if (!pr.success) continue;
    const secs = Array.isArray(pr.data.sections) ? sectionsOf(pr.data.sections) : [];
    if (secs.length && !pages.some((x) => x.slug === pr.data.slug)) pages.push({ slug: pr.data.slug, title: pr.data.title || pr.data.slug, sections: secs });
  }
  const hasContact = pages.some((p) => p.slug === "contact");
  for (const [slug, d] of Object.entries(DEFAULT_PAGES)) if (!pages.some((p) => p.slug === slug)) pages.push({ ...TXT(d.title, d.body), slug });
  if (!hasContact) pages.push({ slug: "contact", title: "Contact", sections: [{ type: "contact", title: "Get in touch", text: "Questions about an order or a product? Send us a message.", email: "", phone: "", address: "", hours: "" }] });
  if (!pages.some((p) => p.slug === "faq")) pages.push({ slug: "faq", title: "FAQ", sections: [{ type: "faq", title: "Frequently asked questions", items: [{ q: "How long does shipping take?", a: "Standard delivery takes 3-5 days." }, { q: "Can I return an item?", a: "Yes, within 30 days of delivery." }] }] });
  const nav = base.nav.length ? base.nav : [{ label: "Shop", href: "/products" }, { label: "Collections", href: "/collections" }, { label: "About", href: "/pages/about" }, { label: "Contact", href: "/pages/contact" }];
  const footer = base.footer.columns.length ? base.footer : {
    text: base.footer.text,
    columns: [
      { title: "Shop", links: [{ label: "All products", href: "/products" }, { label: "Collections", href: "/collections" }, { label: "Search", href: "/search" }] },
      { title: "Help", links: [{ label: "Shipping", href: "/pages/shipping" }, { label: "Returns", href: "/pages/returns" }, { label: "FAQ", href: "/pages/faq" }, { label: "Contact", href: "/pages/contact" }] },
      { title: "Company", links: [{ label: "About", href: "/pages/about" }, { label: "Privacy", href: "/pages/privacy" }, { label: "Terms", href: "/pages/terms" }] },
    ],
  };
  return { name: base.name, tagline: base.tagline, announcement: base.announcement, theme: base.theme, nav, sections, pages, footer };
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

const SECTIONS_GUIDE = `Section types (use "type" exactly):
 {"type":"hero","headline","subheadline","ctaLabel","layout":"centered"|"split"|"overlay","style":"gradient"|"pattern"|"solid"}
 {"type":"products","title","subtitle","columns":2|3|4,"limit":number,"collection":"" or a collection name}
 {"type":"collections","title","subtitle"}   (grid of all collections)
 {"type":"features","title","items":[{"icon":"truck"|"shield"|"heart"|"star"|"refresh"|"leaf"|"gift"|"clock","title","text"}]}
 {"type":"imagetext","title","body","ctaLabel","side":"left"|"right","style":"gradient"|"pattern"|"solid"}
 {"type":"testimonials","title","items":[{"quote","name","role"}]}
 {"type":"stats","items":[{"value":"12k+","label":"Happy customers"}]}   (2 to 4)
 {"type":"banner","text","ctaLabel"}
 {"type":"faq","title","items":[{"q","a"}]}
 {"type":"text","title","body"}   (body may have several paragraphs separated by blank lines)
 {"type":"newsletter","title","text","buttonLabel"}
 {"type":"contact","title","text","email","phone","address","hours"}`;

export const DESIGN_GUIDE = `Return the design as:
{
  "message": short friendly summary,
  "spec": {
    "name", "tagline", "announcement" ("" for none; short top bar message),
    "theme": {"template":"minimal"|"bold"|"boutique" (minimal = clean and airy; bold = heavy type, thick borders; boutique = soft, serif, warm),
      "primary":"#rrggbb","accent":"#rrggbb","background":"#rrggbb","text":"#rrggbb" (must contrast with background),
      "font":"sans"|"serif"|"mono"|"display","radius":"none"|"sm"|"md"|"lg"|"full"},
    "nav": 4 to 6 header links [{"label","href"}] where href is one of: "/products", "/collections", "collection:<Collection name>", "/pages/about", "/pages/contact", "/pages/faq", "/search",
    "sections": 7 to 10 home page sections in a pleasing order (hero first; include products, collections, a trust/features row, a story (imagetext), testimonials, stats or banner, newsletter),
    "footer": {"text","columns":[{"title","links":[{"label","href"}]}]}  (3 columns; hrefs as in nav plus "/pages/shipping","/pages/returns","/pages/privacy","/pages/terms")
  },
  "collections": 3 to 4 collection names that organize the products,
  "products": 8 to 12 products, each {"title","description" (2 sentences),"price" (USD number),"hue" (0-360 image tint),"stock" (number),"collection" (one of the collection names),"options":[{"name":"Size","values":["S","M","L"]}] (optional, at most one option)}
}
${SECTIONS_GUIDE}`;

export const PAGES_GUIDE = `Return {"pages":[...]} with exactly these pages: about, contact, faq, shipping, returns, privacy, terms.
Each page: {"slug","title","sections":[...]} built from the section types below.
- about: 3 to 4 sections (hero-like text, imagetext story, features or stats, testimonials optional)
- contact: one "contact" section with plausible email (info@ the brand's domain style), phone, address, hours
- faq: one "faq" section with 6 to 8 real questions about this business
- shipping, returns, privacy, terms: one "text" section each with 4 to 6 short paragraphs of concrete policy (separate paragraphs with a blank line). Match the business; do not invent legal claims beyond plain, standard terms.
${SECTIONS_GUIDE}`;
