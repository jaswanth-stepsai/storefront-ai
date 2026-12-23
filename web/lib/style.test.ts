// node --experimental-strip-types lib/style.test.ts
import assert from "node:assert/strict";
import { contrast, palette, readableOn, rgb, styleSheet, tokens } from "./style.ts";

const theme = { preset: "", primary: "#ffffff", accent: "#777777", background: "#ffffff", text: "#fefefe", headingFont: "Inter", bodyFont: "system", radius: "md", shadow: "soft", border: "thin", density: "normal", width: "normal", size: "normal" };
const p = palette(theme);
for (const [fg, bg] of [[p.text, p.bg], [p.onPrimary, p.primary], [p.onAccent, p.accent]]) assert(contrast(rgb(fg), rgb(bg)) >= 4.5, `${fg} on ${bg}`);
// every colour gets a readable partner, including awkward mid tones
for (let v = 0; v < 256; v += 3) for (const c of [[v, v, v], [v, 120, 200], [230, v, 40]] as const) {
  const on = readableOn([[...c]]);
  assert(contrast(rgb(on), [...c]) >= 4.5, `${on} on ${c}`);
}
const css = styleSheet({ theme, styles: {
  button: { base: { background: "#111111", color: "#111111" }, hover: { "background-color": "var(--c-bg)" } },
  "productCard.title": { base: { "letter-spacing": "2px" }, mobile: { "font-size": "13px" } },
  "section:s2": { base: { background: "linear-gradient(90deg, #000000, #333333)" } },
  nope: { base: { color: "red" } },
} });
assert(css.includes('.sf .sf-btn{background:#111111 !important;color:#ffffff !important'), css);
assert(css.includes(".sf .sf-btn:hover{background-color:var(--c-bg) !important;color:#111111 !important"), css);
assert(css.includes('.sf .pc [data-p="title"]{letter-spacing:2px !important}@media (max-width:820px){'), css);
assert(css.includes(".sf #s-s2{"), css);
assert(!css.includes("red"), "unknown targets are ignored");
// inside a tinted section, "accent" still means the site's accent, and buttons stay visible on the new background
const tinted = styleSheet({ theme, styles: { "section:s1": { base: { background: "var(--accent)" } } } });
assert(tinted.includes("background:var(--c-accent)"), tinted);
assert(contrast(rgb(tinted.match(/--primary:(#[0-9a-f]{6})/)![1]), rgb(palette(theme).accent)) >= 3, tinted);
assert.equal(tokens(theme)["--bw"], "1px");
// text over a picture follows the shade
const shot = (a: string) => styleSheet({ theme, styles: { "section:s1": { base: { "background-image": `linear-gradient(${a}, ${a}), url("https://x.test/a.jpg")` } } } });
assert(shot("rgba(0,0,0,.5)").includes("color:#ffffff"));
assert(shot("rgba(255,255,255,.7)").includes("color:#111111"));
// a site-wide picture leaves the header and coloured areas alone
const site = styleSheet({ theme, styles: { page: { base: { "background-image": 'url("https://x.test/a.jpg")' } } } });
assert(site.startsWith('.sf{background-image:url("https://x.test/a.jpg")}.sf main{color:#ffffff'), site);
// a layout made on request styles only its own section, with its own class names
const made = styleSheet({ theme, styles: {}, custom: { cl_a: { name: "x", of: "hero", base: "split", rules: [{ on: ".hero-copy > h1", base: { "font-size": "80px" }, mobile: { "font-size": "30px" } }] }, cl_b: { name: "y", of: "card", base: "classic", tree: [], rules: [{ on: ".pic:hover", base: { opacity: "1" } }, { on: "}x", base: { color: "red" } }] } } });
assert(made.includes('.sf [data-mine="cl_a"] .hero-copy > h1{font-size:80px !important}@media (max-width:820px){'), made);
assert(made.includes(".sf .pc[data-mine] .m-pic:hover{opacity:1 !important}") && !made.includes("}x"), made);
console.log("style engine ok");
