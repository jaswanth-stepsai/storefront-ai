// node -r ts-node/register tests/design.test.ts   (no server needed)
import assert from "node:assert/strict";
import { LAYOUTS, PRESETS, SECTIONS } from "../src/generation/catalog";
import { applyPreset, normalizeSpec, safeValue, shuffle } from "../src/generation/spec";
import { imageType } from "../src/platform/media";

for (const [k, c] of [...Object.entries(LAYOUTS), ...Object.entries(SECTIONS)]) {
  assert(c.variants.length >= 10, `${k} has ${c.variants.length} layouts`);
  assert.equal(new Set(c.variants.map((v) => v[0])).size, c.variants.length, `${k} repeats a layout`);
}
for (const p of PRESETS) for (const [k, pool] of Object.entries(p.pools)) {
  const known = (k === "hero" || k === "products" ? SECTIONS[k] : LAYOUTS[k as keyof typeof LAYOUTS]).variants.map((v) => v[0]);
  for (const id of pool!) assert(known.includes(id), `preset ${p.id}: unknown ${k} layout ${id}`);
}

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
console.log("design engine ok");
