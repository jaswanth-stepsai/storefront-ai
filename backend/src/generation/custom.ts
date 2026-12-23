import { z } from "zod";
import { LAYOUTS, SECTIONS, START, TONES, type LayoutKey } from "./catalog";
import { decls, type Decls } from "./declarations";
import { llmLoop, type Msg } from "./llm";

// Layouts made on request (decision 0018). One is either extra styling on top of a catalog layout, or a new arrangement
// of the part's own fields and working pieces. Both are plain data that is checked here: nothing the AI writes is run as code.
// A layout is only the outline: where things sit and how big they are. Colors, fonts, borders and shadows stay with the
// Style panel and the site design, so one layout looks at home on every storefront.
export type Rule = { on: string; base?: Decls; hover?: Decls; mobile?: Decls };
export type Node = { tag?: string; class?: string; text?: string; img?: string; href?: string; show?: string; each?: string; use?: string; tone?: string; kids?: Node[] };
export type Custom = { name: string; of: string; base: string; rules: Rule[]; tree?: Node[]; full?: boolean };

export const CUSTOM_ID = /^cl_[a-z0-9]{6,30}$/;
const TAGS = ["div", "span", "p", "h1", "h2", "h3", "ul", "ol", "li", "figure", "figcaption", "blockquote", "article", "small", "strong", "em", "hr", "details", "summary"] as const;

// ---------- what each part has: words and pictures (fields), lists to repeat, and working pieces (blocks) ----------
type Part = {
  label: string; variants: [string, string][]; build: boolean; fields: string[]; lists: Record<string, string[]>;
  blocks: Record<string, string>; needs: string[]; covers: Record<string, string[]>;
};
const PRODUCT = ["title", "price", "description", "image", "image2", "collection", "badge", "href"];
const NOT_CONTENT = new Set(["style", "columns", "limit", "collection", "card", "sort", "hideSoldOut", "size", "product", "best"]);
const EXTRA: Record<string, Partial<Omit<Part, "label" | "variants">>> = {
  hero: { lists: { products: PRODUCT } },
  products: { fields: ["viewAll", "viewAllHref"], lists: { products: PRODUCT }, blocks: { productCard: "the store's own product card, use inside each products" } },
  featured: { fields: ["name", "price", "description", "picture", "href"], blocks: { buy: "options, quantity and the add to cart button" }, needs: ["buy", "name", "price"] },
  collections: { lists: { collections: ["title", "image", "href"] }, needs: ["collections"] },
  lookbook: { lists: { products: PRODUCT }, covers: { products: ["items"] }, needs: ["products"] },
  newsletter: { blocks: { signup: "email box with its button" }, covers: { signup: ["buttonLabel"] }, needs: ["signup"] },
  contact: { blocks: { form: "the contact form" }, needs: ["form"] },
  countdown: { blocks: { timer: "the running countdown" }, covers: { timer: ["end"] }, needs: ["timer"] },
  video: { blocks: { video: "the video player" }, covers: { video: ["video"] }, needs: ["video"] },
  map: { blocks: { map: "the map" }, covers: { map: ["address"] }, needs: ["map"] },
  beforeafter: { blocks: { compare: "both pictures with a slider between them" }, covers: { compare: ["before", "after", "beforeLabel", "afterLabel"] }, needs: ["compare"] },
  table: { blocks: { table: "the table" }, covers: { table: ["rows"] }, needs: ["table"] },
  tabs: { blocks: { tabs: "all items as clickable tabs" }, covers: { tabs: ["items"] } },
  slideshow: { blocks: { slides: "a slider; put one kid with each items inside" } },
};
const COMPONENTS: Record<string, Omit<Part, "label" | "variants" | "build">> = {
  card: { fields: PRODUCT.filter((f) => f !== "href"), lists: {}, blocks: {}, covers: {}, needs: ["title", "price", "image"] },
  productPage: { fields: ["title", "price", "description", "collection"], lists: {}, covers: { details: ["description"] }, needs: ["title", "price", "gallery", "buy"],
    blocks: { gallery: "all product pictures", buy: "options, quantity and the add to cart button", crumbs: "path back to the shop", details: "folding details, shipping and returns" } },
  header: { fields: [], lists: {}, covers: {}, needs: ["burger", "logo", "menu", "cart"],
    blocks: { burger: "menu button, shows by itself on phones only", logo: "logo or store name", menu: "menu links", search: "search box", account: "account link", cart: "cart link with count" } },
  footer: { fields: ["tagline"], lists: {}, covers: {}, needs: ["logo", "links", "legal"],
    blocks: { logo: "logo or store name", links: "link columns", social: "social links", signup: "newsletter signup", legal: "copyright, region choice and note" } },
};
export function partOf(of: string): Part | null {
  if (of in SECTIONS) {
    const x = EXTRA[of] ?? {}, content = START[of].content as Record<string, unknown>;
    const items = SECTION_FIELDS()[of].items;
    return {
      ...SECTIONS[of], build: of !== "divider", needs: x.needs ?? [], covers: x.covers ?? {}, blocks: { button: "a link styled as the store's button, needs text and href", icon: "an icon, needs text with the icon field", ...x.blocks },
      fields: [...SECTION_FIELDS()[of].fields.filter((f) => !NOT_CONTENT.has(f)), ...(x.fields ?? [])], lists: { ...(items && content.items ? { items: items.filter((f) => !NOT_CONTENT.has(f)) } : {}), ...x.lists },
    };
  }
  if (!(of in LAYOUTS)) return null;
  const c = LAYOUTS[of as LayoutKey], own = COMPONENTS[of];
  return { ...c, build: !!own, ...(own ?? { fields: [], lists: {}, blocks: {}, covers: {}, needs: [] }) };
}
// field names come from the section schemas, so a new field is known here by itself
let known: Record<string, { fields: string[]; items?: string[] }> | undefined;
let source: () => Record<string, { fields: string[]; items?: string[] }> = () => ({});
export const readFieldsFrom = (f: typeof source) => { source = f; };
const SECTION_FIELDS = () => (known ??= source());

// ---------- checks ----------
const COMPOUND = String.raw`(?:[a-z][a-z0-9]{0,11}|\*)?(?:\.[a-zA-Z][\w-]{0,30}){0,3}(?::(?:first-child|last-child|hover|nth-child\((?:odd|even|\d{1,2}|\d{1,2}n(?:\+\d{1,2})?)\)))?(?:::(?:before|after))?`;
const SELECTOR = new RegExp(`^${COMPOUND}(?:(?: > | )${COMPOUND}){0,4}$`);
const FIELD = /\{([a-zA-Z0-9.]{1,30})\}/g;
const short = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

const OUTLINE = /^(display|position|inset(-.+)?|top|right|bottom|left|z-index|float|clear|order|overflow(-.+)?|box-sizing|((min|max)-)?(width|height|inline-size|block-size)|aspect-ratio|object-(fit|position)|margin(-.+)?|padding(-.+)?|gap|(row|column)-gap|grid(-.+)?|flex(-.+)?|(align|justify|place)-.+|columns|column-(count|width|span|fill)|break-(inside|before|after)|text-align|text-wrap|white-space|writing-mode|vertical-align|transform(-origin)?|translate|rotate|scale|font-size|line-height|scroll-.+|visibility|opacity|transition(-.+)?|content|clip-path|list-style(-type)?|-webkit-(line-clamp|box-orient)|counter-.+|pointer-events)$/;
const outlineOnly = (d?: Decls): Decls | undefined => { const kept = Object.entries(d ?? {}).filter(([k]) => OUTLINE.test(k)); return kept.length ? Object.fromEntries(kept) : undefined; };

function rulesOf(raw: unknown): Rule[] {
  if (!Array.isArray(raw)) return [];
  return raw.slice(0, 80).flatMap((r) => {
    const on = short(r?.on, 160).replace(/\s*>\s*/g, " > ").replace(/\s+/g, " ");
    if (typeof r?.on !== "string" || (on && !SELECTOR.test(on))) return [];
    const rule: Rule = { on };
    for (const k of ["base", "hover", "mobile"] as const) { const d = outlineOnly(decls(r[k])); if (d) rule[k] = d; }
    return Object.keys(rule).length > 1 ? [rule] : [];
  });
}
function treeOf(raw: unknown, part: Part, left = { n: 120 }, depth = 0): Node[] {
  if (!Array.isArray(raw) || depth > 8) return [];
  return raw.flatMap((x) => {
    if (!x || typeof x !== "object" || left.n-- <= 0) return [];
    const o = x as Record<string, unknown>, n: Node = {};
    if (TAGS.includes(o.tag as never)) n.tag = o.tag as string;
    if (typeof o.class === "string") { const c = o.class.split(/\s+/).filter((c) => /^[a-zA-Z][\w-]{0,30}$/.test(c)).slice(0, 4).join(" "); if (c) n.class = c; }
    for (const k of ["text", "img", "href"] as const) { const t = short(o[k], 200); if (t) n[k] = t; }
    if (typeof o.show === "string" && /^[a-zA-Z0-9.]{1,30}$/.test(o.show)) n.show = o.show;
    if (typeof o.each === "string" && o.each in part.lists) n.each = o.each;
    if (typeof o.use === "string" && o.use in part.blocks) n.use = o.use;
    if (TONES.includes(o.tone as never)) n.tone = o.tone as string;
    const kids = treeOf(o.kids, part, left, depth + 1);
    if (kids.length) n.kids = kids;
    return [n];
  });
}
export function normalizeCustom(raw: unknown): Custom | null {
  const o = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const part = typeof o.of === "string" ? partOf(o.of) : null;
  if (!part) return null;
  const tree = part.build ? treeOf(o.tree, part) : [], rules = rulesOf(o.rules);
  if (!tree.length && !rules.length) return null;
  const base = part.variants.some((v) => v[0] === o.base) ? (o.base as string) : part.variants[0][0];
  return { name: short(o.name, 40) || "My layout", of: o.of as string, base, rules, ...(tree.length && { tree }), ...(o.full === true && { full: true }) };
}

const walk = (nodes: Node[], f: (n: Node, list?: string) => void, list?: string): void => nodes.forEach((n) => { const l = n.each ?? list; f(n, l); walk(n.kids ?? [], f, l); });
const classesIn = (on: string) => [...on.matchAll(/\.([a-zA-Z][\w-]*)/g)].map((m) => m[1]);

// Everything wrong with a layout, in words the model can act on. Empty means it can be used.
export function problems(c: Custom, raw: unknown, outline: string, skips: string[] = []): string[] {
  const part = partOf(c.of)!, out: string[] = [];
  const asked = Array.isArray((raw as any)?.rules) ? (raw as any).rules.length : 0;
  if (asked > c.rules.length) out.push(`${asked - c.rules.length} of the rules could not be used; "on" is a simple selector such as ".copy h2", values are plain CSS without url() or !important, and only properties that place or size things are allowed (no colors, backgrounds, fonts, borders or shadows)`);
  for (const r of c.rules) {
    const cols = r.base?.["grid-template-columns"] ?? "";
    const many = !/auto-fi/.test(cols) && (/repeat\(\s*[2-9]/.test(cols) || cols.replace(/\([^()]*\)/g, "").trim().split(/\s+/).length > 1);
    if (many && !r.mobile?.["grid-template-columns"] && !r.mobile?.display) out.push(`"${r.on}" has several columns; add "mobile" with "grid-template-columns" for phones`);
  }
  if (!c.tree) {
    // styling can only reach what is really on the page
    const [root, ...inside] = outline.split("\n"), has = (text: string, cls: string) => new RegExp(`\\.${cls}(?![\\w-])`).test(text);
    if (outline) for (const cls of new Set(c.rules.flatMap((r) => classesIn(r.on)))) if (!has(inside.join("\n"), cls)) out.push(has(root, cls) ? `".${cls}" is the part itself; use "on":"" for it and leave it out of other selectors` : `there is no ".${cls}" in this part`);
    return out;
  }
  const classes = new Set<string>(), used = new Set<string>();
  walk(c.tree, (n, list) => {
    n.class?.split(" ").forEach((x) => classes.add(x));
    if (n.each) used.add(n.each);
    if (n.use) { used.add(n.use); (part.covers[n.use] ?? []).forEach((f) => used.add(f)); }
    if (n.each) (part.covers[n.each] ?? []).forEach((f) => used.add(f));
    for (const v of [n.text, n.img, n.href, n.show && `{${n.show}}`]) for (const [, f] of (v ?? "").matchAll(FIELD)) {
      const [, item] = f.match(/^item\.(.+)$/) ?? [];
      if (item === "n" && list) continue;
      if (item ? !list || !part.lists[list].includes(item) : !part.fields.includes(f)) out.push(`{${f}} does not exist here`);
      else used.add(item ? `${list}.${item}` : f);
    }
    // shoppers' words must stay editable and translatable, so they come from fields
    if (/\p{L}/u.test((n.text ?? "").replace(FIELD, ""))) out.push(`"${n.text}" has fixed words; use fields only`);
    if (n.href && !/^\{[a-zA-Z.0-9]+\}$/.test(n.href)) out.push(`href "${n.href}" must be a field`);
    if (n.img && !/^\{[a-zA-Z.0-9]+\}$/.test(n.img)) out.push(`img "${n.img}" must be a field`);
    if (n.use === "button" && !(n.text && n.href)) out.push('a "button" needs text and href');
    if (n.use === "productCard" && list !== "products") out.push('"productCard" only works inside each "products"');
    if (c.of === "card" && n.href) out.push("the whole card is already a link; leave out href");
  });
  for (const cls of new Set(c.rules.flatMap((r) => classesIn(r.on)))) if (!classes.has(cls)) out.push(`a rule uses ".${cls}" but no node has that class`);
  const shown = (f: string) => used.has(f) || skips.includes(f);
  // working pieces can never be left out; words only when the merchant asked for it
  for (const f of part.needs) if (!used.has(f)) out.push(`"${f}" is missing`);
  if (!COMPONENTS[c.of]) {
    for (const f of part.fields) if (!/image|picture|Href\d?$|viewAll|^description$/i.test(f) && !shown(f)) out.push(`{${f}} is not shown anywhere`);
    if (part.lists.items && !used.has("items")) out.push('the list "items" is not shown');
    else if (used.has("items") && !Object.entries(part.covers).some(([b, f]) => used.has(b) && f.includes("items"))) for (const f of part.lists.items ?? []) if (!/image|Href$/i.test(f) && !shown(`items.${f}`) && !shown(f)) out.push(`{item.${f}} is not shown for items`);
    if (c.of === "products" && !used.has("products")) out.push('the list "products" is not shown');
    if (used.has("ctaLabel") && !used.has("ctaHref")) out.push("the button has no {ctaHref}");
  }
  return [...new Set(out)].slice(0, 12);
}

// ---------- making one ----------
const CSS_HELP = `"rules": [{"on":"<selector inside the part, or \\"\\" for the part itself>","base":{"css-property":"value"},"hover":{},"mobile":{}}]. "mobile" is for screens under 820px.
Selectors are simple: tag, .class, "a b", "a > b", :first-child, :last-child, :nth-child(2n), :hover, ::before, ::after. No url(), no @rules, no !important.
Only properties that place or size things: display, grid, flex, position, inset, margin, padding, gap, width, height, aspect-ratio, object-fit, order, text-align, font-size, transform, overflow, opacity and the like. Never colors, backgrounds, font families, borders, corners or shadows: the merchant sets those elsewhere. Use clamp() for large type. Everything must fit a 360px wide phone without scrolling sideways.`;
const listOf = (part: Part) => part.variants.map(([id, label]) => `${id} (${label})`).join(", ");

// "answer": nothing to build, the request is about looks. "later" names where the merchant changes those once the layout is saved.
export type Made = { how: "same" | "restyle" | "new"; message: string; base: string; custom: Custom } | { how: "answer"; message: string };
type Ask = { of: string; talk: Msg[]; outline: string; current?: Custom; about: string };

const Verdict = z.object({ verdict: z.enum(["same", "restyle", "new", "style"]).catch("restyle"), layout: z.string().catch(""), name: z.string().catch(""), message: z.string().catch(""), later: z.enum(["part", "site"]).nullish().catch(null) });
const outlineOk = (o: string) => o.replace(/[^\w\s.#[\]="-]/g, "").slice(0, 5000);

const WHERE = { part: "change it under Style", site: "change it in Site design, where colors and fonts are set for every page" };
const styleAnswer = (later: "part" | "site", has: boolean) => has ? `This layout can already do that. Save it, then ${WHERE[later]}.` : `You don't need a new layout for that. Close this and ${WHERE[later]}.`;
const withLater = (message: string, later?: "part" | "site" | null) => (later ? `${message} For the look, save the layout first, then ${WHERE[later]}.` : message);
const STYLE_RULE = `A layout is only the outline: what sits where, how big, in which order and grouping. Looks are changed elsewhere after saving.
- When the last request is ONLY about looks (colors, backgrounds, pictures behind, fonts, bold, borders, round corners, shadows, hover colors, exact words), reply {"verdict":"style","later":"part"} and nothing else. Use "later":"site" when it is about colors, fonts or shapes of the whole site.
- When it asks for a layout AND looks, do the layout part and add "later":"part" or "later":"site"; otherwise "later":null. In "message" speak only of the layout and leave the looks out completely: they are NOT changed, and the merchant is told separately where to do that.`;

// First look for a layout that already does it, then try placing things differently in the closest one, and only then build a new one.
export async function makeLayout(o: Ask): Promise<Made> {
  const part = partOf(o.of)!, outline = outlineOk(o.outline), has = !!o.current;
  if (!o.current?.tree) {
    const system = `You arrange parts of an online store together with a merchant. They describe a layout for "${part.label}" and may refine it over several messages. Reply with ONE JSON object:
{"verdict":"same"|"restyle"|"new"|"style","layout":"<id>","name":"<2-4 word name>","message":"<one short friendly sentence for the merchant about what they get, plain words, no CSS terms; for \"same\", name the layout>","later":null|"part"|"site","rules":[...]}
${STYLE_RULE}
- "same": one of the existing layouts, by its name, already is what they ask for. Check this first. When the request says nothing beyond that layout (for example "text left, picture right" and there is a "Text and image" layout), the answer is "same" with no rules; do not add anything they did not ask for.
- "restyle": the closest existing layout plus rules gets there. Rules can move, resize, overlap, reorder or hide what is in the page structure below, nothing else.
- "new": ${part.build ? "the pieces would have to be grouped, nested or repeated differently from the page structure, or a piece that is not in it is needed. No rules." : "never use this here; choose the closest layout and place things with rules."}
Existing layouts: ${listOf(part)}.
Page structure now (first line is the part itself, below it what is inside; the same pieces in every layout):
${outline || "(not known; place only the part itself with \"on\":\"\")"}
${CSS_HELP}
${o.about}`;
    const now: Msg[] = o.current ? [{ role: "system", content: `The layout so far is based on "${o.current.base}" with these rules:\n${JSON.stringify(o.current.rules)}\nKeep what they do not ask to change and return ALL rules.${o.current.rules.length ? ' Answer "same" only if they ask to drop all of this for a built-in layout.' : ""}` }] : [];
    const first = await llmLoop([{ role: "system", content: system }, ...now, ...o.talk], (raw, last) => {
      const v = Verdict.parse(raw);
      if (v.verdict === "style") return { how: "answer" as const, message: styleAnswer(v.later ?? "part", has) };
      if (v.verdict === "new" && part.build) return "new" as const;
      const base = part.variants.find((x) => x[0] === v.layout);
      if (!base) throw new Error(`"layout" must be one of the existing ids`);
      const name = short(v.name, 40) || o.current?.name || base[1];
      if (v.verdict === "same") return { how: "same" as const, message: withLater(v.message || `You already have this one: ${base[1]}.`, v.later), base: base[0], custom: { name, of: o.of, base: base[0], rules: [] } };
      const custom = normalizeCustom({ ...raw, of: o.of, base: base[0], name, tree: undefined });
      const wrong = custom ? problems(custom, raw, outline) : ["no usable rules"];
      if (wrong.length) { if (last && part.build) return "new" as const; throw new Error(wrong.join("; ")); }
      return { how: "restyle" as const, message: withLater(v.message || "Here is your layout.", v.later), base: base[0], custom: custom! };
    });
    if (first !== "new") return first;
  }
  const fields = `Fields: ${part.fields.map((f) => `{${f}}`).join(" ") || "none"}.
Lists for "each": ${Object.entries(part.lists).map(([k, f]) => `${k} with ${f.map((x) => `{item.${x}}`).join(" ")}, and {item.n} for its number`).join("; ") || "none"}.
Working pieces for "use": ${Object.entries(part.blocks).map(([k, t]) => `${k} (${t})`).join("; ") || "none"}.${part.needs.length ? `\nMust be there: ${part.needs.join(", ")}.` : ""}`;
  const system = `You build a new layout for the "${part.label}" part of an online store, as data, together with a merchant who may refine it over several messages. Reply with ONE JSON object:
{"verdict":"new","name":"<2-4 word name>","message":"<one short friendly sentence for the merchant, plain words>","later":null,"full":true if it should reach the screen edges, else false,"tree":[node,...],"rules":[...],"skips":[]}
${STYLE_RULE}
A node: {"tag":"${TAGS.join("|")}","class":"name","text":"{field}","kids":[nodes]} and optionally:
- "img":"{image}" shows a picture (a drawn placeholder when the merchant has none), "href":"{ctaHref}" makes the node a link
- "each":"items" repeats the node for every entry; inside it use {item.field}
- "use":"<piece>" puts a working piece there; "show":"field" shows the node only when that field is filled
- "tone":"primary|surface|inverse|accent" sets an area apart in one of the store's own colors, when the layout needs a panel or strip
${fields}
All words come from fields; signs like → or “ are fine. Show every field, also ones that are empty now. Put a field in "skips" only when the merchant asked to leave it out.
Every class in rules must be on a node. Start each class with a letter. Give pictures a size with aspect-ratio and object-fit: cover.
${CSS_HELP}
${o.about}`;
  const now: Msg[] = o.current?.tree ? [{ role: "system", content: `The layout so far:\n${JSON.stringify({ full: !!o.current.full, tree: o.current.tree, rules: o.current.rules })}\nKeep what they do not ask to change and return the FULL layout.` }] : [];
  return llmLoop([{ role: "system", content: system }, ...now, ...o.talk], (raw) => {
    const v = Verdict.parse(raw);
    if (v.verdict === "style") return { how: "answer" as const, message: styleAnswer(v.later ?? "part", has) };
    const custom = normalizeCustom({ ...raw, of: o.of, base: o.current?.base, name: short(raw.name, 40) || o.current?.name });
    if (!custom?.tree) throw new Error('"tree" is missing or empty');
    const wrong = problems(custom, raw, "", Array.isArray(raw.skips) ? raw.skips.map((s) => String(s).replace(/[{}]|^item\./g, "")) : []);
    if (wrong.length) throw new Error(wrong.join("; "));
    return { how: "new" as const, message: withLater(short(raw.message, 300) || "Here is your new layout.", v.later), base: custom.base, custom };
  });
}
