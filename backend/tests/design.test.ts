// node -r ts-node/register tests/design.test.ts   (no server needed)
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { FONTS, FONT_PAIRS, ICONS, LAYOUTS, OPTIONS, PALETTES, PRESETS, SECTIONS, SECTION_OPTIONS, START, TEMPLATES, suggestTemplates } from "../src/generation/catalog";
import { normalizeCustom, partOf, problems, type Node } from "../src/generation/custom";
import { composeDesign } from "../src/generation/generate";
import { applyPreset, applyTemplate, normalizeSpec, safeValue, shuffle, starts } from "../src/generation/spec";
import { imageType } from "../src/platform/media";

for (const [k, c] of [...Object.entries(LAYOUTS), ...Object.entries(SECTIONS)]) {
  assert(c.variants.length >= 10, `${k} has ${c.variants.length} layouts`);
  assert.equal(new Set(c.variants.map((v) => v[0])).size, c.variants.length, `${k} repeats a layout`);
}
for (const p of PRESETS) for (const [k, pool] of Object.entries(p.pools)) {
  const known = (k === "hero" || k === "products" ? SECTIONS[k] : LAYOUTS[k as keyof typeof LAYOUTS]).variants.map((v) => v[0]);
  for (const id of pool!) assert(known.includes(id), `preset ${p.id}: unknown ${k} layout ${id}`);
}


// everything the catalog names must exist
const unique = (ids: string[], what: string) => assert.equal(new Set(ids).size, ids.length, `${what} repeats an id`);
unique(PRESETS.map((p) => p.id), "presets"); unique(TEMPLATES.map((t) => t.id), "templates"); unique(PALETTES.map((p) => p.id), "palettes");
for (const f of [...FONT_PAIRS, ...PRESETS.map((p) => p.theme)].flatMap((p) => [p.headingFont, p.bodyFont])) assert((FONTS as readonly string[]).includes(f), `unknown font ${f}`);
for (const t of TEMPLATES) {
  assert(PRESETS.some((p) => p.id === t.preset), `${t.id}: unknown preset ${t.preset}`);
  for (const s of t.home) assert(SECTIONS[s.type]?.variants.some((v) => v[0] === s.variant), `${t.id}: unknown ${s.type} layout ${s.variant}`);
}
// text must be readable on the page, and the main color must stand out from it
const lum = (h: string) => { const [r, g, b] = [1, 3, 5].map((i) => { const c = parseInt(h.slice(i, i + 2), 16) / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const ratio = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
for (const { id, c } of [...PRESETS.map((p) => ({ id: p.id, c: p.theme })), ...PALETTES.map((p) => ({ id: p.id, c: p.colors }))]) assert(ratio(c.text, c.background) >= 7, `${id}: text is hard to read`);

// every new section type starts with content that passes its own checks
assert.deepEqual(Object.keys(START).sort(), Object.keys(SECTIONS).sort());
for (const [type, s] of Object.entries(starts())) assert(Object.keys(s.content).length, `${type} has no starting content`);

// the storefront draws every layout, option and icon the catalog offers
const web = join(__dirname, "../../web");
const css = readdirSync(join(web, "app/s/[slug]/styles")).map((f) => readFileSync(join(web, "app/s/[slug]/styles", f), "utf8")).join("\n");
for (const [k, c] of [...Object.entries(LAYOUTS), ...Object.entries(SECTIONS)]) for (const [id] of c.variants.slice(1)) {
  // drawn by the component itself, or the plain look
  if (["footer inverse", "divider line", "faq open", "pricing color", "ticker plain"].includes(`${k} ${id}`)) continue;
  assert(css.includes(`${{ button: "data-btn", heading: "data-head", cart: "data-cart" }[k] ?? "data-v"}="${id}"`), `no style for ${k} ${id}`);
}
for (const o of Object.values(OPTIONS).flat()) for (const [id] of o.choices.slice(1)) assert(o.key === "footerTone" || css.includes(`"${o.key}-${id}"`) || css.includes(`${o.key}-${id}`), `no style for ${o.key} ${id}`);
for (const [k, o] of Object.entries(SECTION_OPTIONS)) for (const [id] of o.choices.slice(1)) assert(`${k} ${id}` === "anim fade" || css.includes(`[data-${k}="${id}"]`), `no style for ${k} ${id}`);
const drawings = readFileSync(join(web, "components/sf/icons.tsx"), "utf8");
for (const i of ICONS) assert(drawings.includes(`  ${i}: "`), `no drawing for icon ${i}`);

// an old saved design still loads
const old = normalizeSpec({ name: "Old", theme: { template: "bold", font: "serif" }, sections: [{ type: "hero", headline: "Hi", layout: "split" }, { type: "imagetext", side: "right" }] });
assert.deepEqual(old.sections.map((s) => s.variant), ["split", "right"]);
assert.equal(old.layout.button, "brutal");
assert.equal(old.theme.bodyFont, "serif");
assert.deepEqual(old.pages, [], "no forced pages");

// micro styles cannot break out of their rule
for (const bad of ["red;} body{display:none", "</style><script>", 'url("http://x/y")', "expression(alert(1))", "u\\72l(x)", "red /*"]) assert.equal(safeValue(bad), null, bad);
assert.equal(safeValue("linear-gradient(90deg, var(--primary), #fff)"), "linear-gradient(90deg, var(--primary), #fff)");
const styled = normalizeSpec({ ...old, styles: { button: { base: { "border-width": "2px", behavior: "x", color: "}" } }, "body}": { base: { color: "red" } } } });
assert.deepEqual(styled.styles, { button: { base: { "border-width": "2px" } } });

// shuffling changes looks, never words; chat edits keep what the model leaves out
let n = 0;
const rand = () => ((n = (n + 0.137) % 1), n);
// picking a style never moves anything unless asked, and is the same every time
assert.deepEqual(applyPreset(styled, "neon").layout, styled.layout);
assert.deepEqual(applyPreset(styled, "neon").sections, styled.sections);
assert.deepEqual(applyPreset(styled, "neon", true), applyPreset(styled, "neon", true));
assert.equal(applyPreset(styled, "neon", true).layout.header, "floating");
const next = shuffle(applyPreset(styled, "neon"), "all", rand);
assert.equal(next.sections[0].type, "hero");
assert.equal((next.sections[0] as { headline: string }).headline, "Hi");
assert.deepEqual(next.styles, styled.styles);
assert.deepEqual(normalizeSpec({ ...next, styles: undefined, layout: undefined }, next).layout, next.layout);
assert.deepEqual(normalizeSpec(JSON.parse(JSON.stringify(next))), next, "normalizing twice changes nothing");

// a template keeps the merchant's words, hides what it does not use, and can be applied twice
const mine = normalizeSpec({ name: "Mine", sections: [{ type: "hero", headline: "My words" }, { type: "contact", title: "Call us" }] });
const tpl = applyTemplate(mine, "coffee");
assert.equal((tpl.sections[0] as { headline: string }).headline, "My words");
assert.deepEqual([tpl.sections[0].variant, tpl.sections[1].type, tpl.theme.preset], ["poster", "ticker", "roastery"]);
assert.equal(tpl.sections.find((s) => s.type === "contact")!.hidden, true);
assert.equal(applyTemplate(tpl, "coffee").sections.length, tpl.sections.length);
assert.equal(applyTemplate(mine, "nope"), mine);
for (const t of TEMPLATES) assert.deepEqual(applyTemplate(mine, t.id).sections.filter((s) => !s.hidden).map((s) => s.type), t.home.map((h) => h.type), t.id);
// the brief picks the kind of business; the AI's sections get that template's layouts
assert.equal(suggestTemplates("We roast coffee beans and sell espresso")[0].id, "coffee");
const made = composeDesign({ name: "Bean", template: "coffee", theme: { primary: "#123456" }, sections: [{ type: "hero", headline: "Hi" }, { type: "quote", text: "Good" }] }, suggestTemplates("coffee beans"));
assert.deepEqual([made.sections[0].variant, made.theme.primary, made.theme.preset], ["poster", "#123456", "roastery"]);
// options keep only known choices that differ from the default; dates and link names must be well formed
const opt = normalizeSpec({ options: { cardRatio: "tall", cardHover: "zoom", evil: "x", headerSize: "nope" }, sections: [{ type: "text", pad: "xl", edge: "x", from: "2026-01-01", until: "soon", anchor: "a b" }] });
assert.deepEqual(opt.options, { cardRatio: "tall" });
assert.deepEqual(["pad", "edge", "from", "until", "anchor"].map((k) => (opt.sections[0] as unknown as Record<string, unknown>)[k]), ["xl", undefined, "2026-01-01", undefined, undefined]);

// picture backgrounds, only from safe addresses; site settings keep only well-formed ids
const pic = 'linear-gradient(rgba(0,0,0,.5), rgba(0,0,0,.5)), url("https://x.test/a.jpg")';
assert.equal(safeValue(pic), pic);
assert.equal(safeValue('url("http://localhost:9000/public/media/media_ab12")'), 'url("http://localhost:9000/public/media/media_ab12")');
for (const bad of ['url("javascript:x")', 'url(https://x.test/a.jpg)', 'url("https://x.test/a.jpg"), url(//evil)']) assert.equal(safeValue(bad), null, bad);
const set = normalizeSpec({ ...next, site: { gaId: "G-ABC123", pixelId: "1);alert(1)", whatsapp: "+1 555 000 1234", social: { instagram: "javascript:x" } } });
assert.deepEqual([set.site.gaId, set.site.pixelId, set.site.whatsapp, set.site.social.instagram], ["G-ABC123", "", "+1 555 000 1234", ""]);
assert.deepEqual(normalizeSpec({ ...set, site: undefined }, set).site, set.site);

assert.equal(imageType(Buffer.from("<svg xmlns='http://www.w3.org/2000/svg'/>")), null);
assert.equal(imageType(Buffer.from("89504e470d0a1a0a0000000d", "hex")), "image/png");
// ---------- layouts made on request ----------
// a layout that shows everything a part has is accepted for every part that can be built, and stays as it was after another check
const showAll = (of: string): Node[] => {
  const p = partOf(of)!, covered = Object.entries(p.covers).filter(([b]) => b in p.blocks).flatMap(([, f]) => f);
  return [
    ...p.fields.filter((f) => !covered.includes(f) && !/href|image|picture/i.test(f)).map((f) => ({ tag: "p", class: "word", text: `{${f}}` })),
    ...(p.fields.includes("ctaLabel") ? [{ use: "button", text: "{ctaLabel}", href: "{ctaHref}" }] : []), ...(of === "card" ? [{ img: "{image}" }] : []),
    ...Object.entries(p.lists).map(([l, f]) => ({ each: l, class: "entry", kids: f.filter((x) => !/href|image/i.test(x)).map((x) => ({ text: `{item.${x}}` })) })),
    ...Object.keys(p.blocks).filter((b) => !["button", "icon", "productCard", "slides"].includes(b)).map((use) => ({ use })),
  ];
};
for (const of of [...Object.keys(SECTIONS), ...Object.keys(LAYOUTS)]) {
  if (!partOf(of)!.build) continue;
  const raw = { of, name: "All", tree: showAll(of), rules: [] }, c = normalizeCustom(raw)!;
  assert.deepEqual(problems(c, raw, ""), [], of);
  assert.deepEqual(normalizeCustom(JSON.parse(JSON.stringify(c))), c, of);
}
const bad = (tree: unknown[], rules: unknown[] = [], of = "quote") => { const raw = { of, tree, rules }; return problems(normalizeCustom(raw)!, raw, "").join(" | "); };
const quote = [{ class: "a", text: "{text}" }, { text: "{name}, {role}" }];
assert.equal(bad(quote, [{ on: ".a", base: { width: "50%" } }]), "");
assert.match(bad([{ text: "{text}" }]), /\{name\} is not shown/);
assert.match(bad([...quote, { text: "Buy now" }]), /fixed words/);
assert.match(bad([...quote, { text: "{secret}" }]), /does not exist/);
assert.match(bad(quote, [{ on: ".gone", base: { width: "50%" } }]), /no node has that class/);
assert.match(bad(quote, [{ on: ".a", base: { "grid-template-columns": "1fr 1fr" } }]), /for phones/);
assert.match(bad([{ text: "{title}" }], [], "newsletter"), /"signup" is missing/);
// styling can only point at what is on the page
const restyled = { of: "hero", base: "split", rules: [{ on: ".hero-copy h1", base: { "font-size": "80px" } }, { on: ".nothing", base: { width: "50%" } }] };
assert.deepEqual(problems(normalizeCustom(restyled)!, restyled, "section.sx\n div.hero\n  div.hero-copy\n   h1"), ['there is no ".nothing" in this part']);
assert.match(problems(normalizeCustom({ ...restyled, rules: [{ on: ".sx h1", base: { width: "50%" } }] })!, {}, "section.sx\n h1")[0], /is the part itself/);
// a layout is only the outline: looks are left to the Style panel and the site design
assert.deepEqual(normalizeCustom({ of: "hero", rules: [{ on: "h1", base: { "font-size": "80px", color: "red", "border-radius": "9px", "background-image": "none", "font-family": "Inter", "box-shadow": "none" }, hover: { color: "blue" } }] })!.rules, [{ on: "h1", base: { "font-size": "80px" } }]);
assert.match(bad(quote, [{ on: ".a", base: { color: "red" } }]), /no colors/);
// nothing that could run or reach outside survives
const evil = normalizeCustom({ of: "quote", tree: [{ tag: "script", text: "{text}", onclick: "x()", class: 'a" onload="x' }, { tag: "iframe" }, { use: "eval" }], rules: [{ on: "a}</style>", base: { color: "red" } }, { on: ".a", base: { content: "url(https://evil.test/x)", width: "9px;}" } }] })!;
assert(!/script|iframe|onclick|onload|eval|evil|style/.test(JSON.stringify(evil)), JSON.stringify(evil));
assert.equal(normalizeCustom({ of: "divider", tree: [{ tag: "p" }] }), null);
// a design keeps a copy only of layouts it uses, and choosing another layout lets go of them
const kept = normalizeSpec({ sections: [{ type: "quote", text: "Hi", mine: "cl_abcdef1" }, { type: "hero", mine: "cl_abcdef1" }], custom: { cl_abcdef1: { of: "quote", tree: quote }, cl_abcdef2: { of: "card", rules: [{ on: "", base: { width: "50%" } }] } }, mine: { card: "cl_abcdef2", header: "cl_abcdef2" } });
assert.deepEqual([kept.sections[0].mine, kept.sections[1].mine, kept.mine, Object.keys(kept.custom)], ["cl_abcdef1", undefined, { card: "cl_abcdef2" }, ["cl_abcdef1", "cl_abcdef2"]]);
assert.deepEqual(normalizeSpec(shuffle(kept, "all")).custom, {});
assert.deepEqual(Object.keys(normalizeSpec({ ...kept, custom: undefined }, kept).custom), Object.keys(kept.custom));

console.log("design engine ok");
