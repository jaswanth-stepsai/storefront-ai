// Every layout of every component renders through the running stack. `docker compose up` first; node tests/design-e2e.mjs [--keep] [--ai]
import assert from "node:assert/strict";

const API = process.env.API_URL || "http://localhost:9000", WEB = process.env.WEB_URL || "http://localhost:3000";
let token;
const call = async (path, o = {}) => {
  const r = await fetch(API + path, { method: o.method ?? (o.json ? "POST" : "GET"), headers: { "content-type": "application/json", ...(token && { authorization: `Bearer ${token}` }) }, body: o.json && JSON.stringify(o.json) });
  return { status: r.status, body: await r.json().catch(() => null) };
};
const ok = async (path, o) => { const r = await call(path, o); assert.equal(r.status, 200, `${path} -> ${r.status} ${JSON.stringify(r.body)}`); return r.body; };
const page = async (path) => {
  const r = await fetch(WEB + path);
  const html = await r.text();
  assert.equal(r.status, 200, `${path} -> ${r.status}`);
  assert(!/__next_error__|Application error/.test(html), `${path} crashed while rendering`);
  return html;
};

const email = `design-${crypto.randomUUID().slice(0, 13)}@example.test`;
token = (await ok("/platform/auth/signup", { json: { email, name: "Design test", password: "design-test-pass" } })).token;
const { storefront } = await ok("/platform/storefronts", { json: { name: `Design check ${Date.now()}`, sample: true } });
const slug = storefront.slug, api = `/platform/storefronts/${slug}`, draft = storefront.preview_slug;
const published = await page(`/s/${slug}`);
const catalog = await ok("/platform/design");

const spec = storefront.spec;
spec.announcement = "Free shipping this week";
spec.sections = Object.keys(catalog.sections).map((type, i) => ({ ...catalog.starts[type].content, type, id: `t${i}`, title: `T ${type}`, headline: "Headline" }));
const nthOption = (o, i) => o.choices[i % o.choices.length][0];
spec.pages = [{ slug: "about", title: "About", sections: [{ type: "text", title: "About", body: "Hello" }] }];
const most = Math.max(...[...Object.values(catalog.layouts), ...Object.values(catalog.sections)].map((c) => c.variants.length));
for (let i = 0; i < most; i++) {
  const nth = (c) => c.variants[i % c.variants.length][0];
  spec.layout = Object.fromEntries(Object.entries(catalog.layouts).map(([k, c]) => [k, nth(c)]));
  spec.sections = spec.sections.map((s) => ({ ...s, variant: nth(catalog.sections[s.type]), tone: catalog.tones[i % catalog.tones.length], ...Object.fromEntries(Object.entries(catalog.sectionOptions).map(([k, o]) => [k, nthOption(o, i)])) }));
  spec.options = Object.fromEntries(Object.values(catalog.options).flat().map((o) => [o.key, nthOption(o, i)]));
  spec.theme = { ...spec.theme, ...Object.fromEntries(Object.entries(catalog.scales).map(([k, l]) => [k, l[i % l.length]])) };
  const saved = (await ok(api, { method: "PATCH", json: { spec } })).storefront.draft;
  assert.deepEqual(saved.sections.map((s) => s.variant), spec.sections.map((s) => s.variant));
  const home = await page(`/s/${draft}`);
  for (const s of spec.sections) assert(home.includes(`id="s-${s.id}"`), `${s.type} missing from home (layouts ${i})`);
  await Promise.all(["/products", "/collections", "/search?q=a", "/p/sample-1", "/cart", "/pages/about"].map((p) => page(`/s/${draft}${p}`)));
}
console.log(`rendered ${most} layout rounds`);

// shoppers see nothing until publish
assert(published.includes("Why shop with us") && (await page(`/s/${slug}`)).includes("Why shop with us"), "live page changed before publish");
assert.equal((await fetch(`${API}/public/storefronts/${slug}~wrongkey`)).status, 404);
await ok(`${api}/versions`, { json: { save: "My saved draft" } });
assert.equal((await ok(`${api}/publish`, { json: {} })).storefront.unpublished, false);
assert((await page(`/s/${slug}`)).includes("T features"), "publish did not reach the live page");
await ok(api, { method: "PATCH", json: { spec: { ...spec, name: "Only a draft" } } });
assert.equal((await ok(`${api}/publish`, { json: { discard: true } })).storefront.unpublished, false);
const saved = (await ok(`${api}/versions`)).versions.find((v) => v.kind === "saved");
await ok(`${api}/versions`, { json: { id: saved.id } });
await ok(`${api}/versions`, { json: { remove: saved.id } });
assert(!(await ok(`${api}/versions`)).versions.some((v) => v.id === saved.id));

// micro styles reach the page; hostile ones don't
spec.styles = { button: { base: { "border-width": "7px", background: "</style><script>alert(1)</script>" } } };
await ok(api, { method: "PATCH", json: { spec } });
const styled = await page(`/s/${draft}`);
assert(styled.includes("border-width:7px !important") && !styled.includes("alert(1)"));

// a removed page is really gone, and links to it disappear
await ok(api, { method: "PATCH", json: { spec: { ...spec, pages: [], nav: [{ label: "About us link", href: "/pages/about" }] } } });
assert(!(await page(`/s/${draft}`)).includes("About us link"));

const logo = await ok(`${api}/media`, { json: { data: "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==" } });
assert.equal((await fetch(logo.url)).headers.get("content-type"), "image/png");
assert.equal((await call(`${api}/media`, { json: { data: Buffer.from("<svg/>".repeat(5)).toString("base64") } })).status, 400);

// a picture behind a section, and site settings, reach the page
const behind = `linear-gradient(rgba(0,0,0,.5), rgba(0,0,0,.5)), url("${logo.url}")`;
await ok(api, { method: "PATCH", json: { spec: { ...spec, styles: { "section:t0": { base: { "background-image": behind } } }, sections: spec.sections.map((x, i) => (i ? x : { ...x, show: "desktop", anim: "up" })), site: { seoTitle: "Found on Google", favicon: logo.url, social: { instagram: "https://instagram.com/shop" }, whatsapp: "+1 555 000 1234" } } } });
const rich = await page(`/s/${draft}`);
for (const part of [`url("${logo.url}")`, "<title>Found on Google</title>", "https://instagram.com/shop", "https://wa.me/15550001234", 'data-show="desktop"', 'data-anim="up"']) assert(rich.includes(part), `missing on the page: ${part}`);

// planned sections: hidden from shoppers outside their days, visible in the preview
await ok(api, { method: "PATCH", json: { spec: { ...spec, options: { cardRatio: "tall" }, sections: [{ type: "text", id: "past", title: "Old offer", body: "x", until: "2020-01-01" }, { type: "text", id: "now", title: "Current offer", body: "x", anchor: "offers" }] } } });
const planned = await page(`/s/${draft}`);
assert(planned.includes("Old offer") && planned.includes('id="offers"') && planned.includes('data-o="cardRatio-tall"'));
await ok(`${api}/publish`, { json: {} });
const livePage = await page(`/s/${slug}`);
assert(livePage.includes("Current offer") && !livePage.includes("Old offer"));

// a template rebuilds the home page and keeps the words
const tpl = (await ok(`${api}/shuffle`, { json: { template: "coffee" } })).spec;
assert.deepEqual([tpl.theme.preset, tpl.sections[0].variant, tpl.sections.find((x) => x.id === "now").hidden], ["roastery", "poster", true]);
await page(`/s/${draft}`);
for (const [json, status] of [[{}, 400], [{ request: "x", section: "gone" }, 404], [{ request: "x", page: "gone" }, 404]]) assert.equal((await call(`${api}/write`, { json })).status, status, JSON.stringify(json));

const styles = (await ok(`${api}/shuffle`, { json: { preset: "luxe" } })).spec;
assert.equal(styles.theme.preset, "luxe");
assert((await ok(`${api}/shuffle`, { json: { what: "all" } })).spec.sections.length);
await page(`/s/${draft}`);
assert((await ok(`${api}/versions`)).versions.length > 3);

// two editors: the second save on an old design is refused, and nothing is lost
const seen = (await ok(api)).storefront;
const edit = (tagline, rev) => call(api, { method: "PATCH", json: { spec: { ...seen.draft, tagline }, rev } });
assert.equal((await edit("first", seen.rev)).status, 200);
assert.equal((await edit("second", seen.rev)).status, 409);
assert.equal((await ok(api)).storefront.draft.tagline, "first");
assert.equal((await edit("second", (await ok(api)).storefront.rev)).status, 200);

// another account cannot touch it
const mine = token;
token = (await ok("/platform/auth/signup", { json: { email: `x-${email}`, name: "Other", password: "design-test-pass" } })).token;
for (const [p, o] of [["/media", { json: { data: "" } }], ["/shuffle", { json: {} }], ["/write", { json: { request: "x" } }], ["/publish", { json: {} }], ["/versions", { json: { save: "x" } }], ["", { method: "PATCH", json: { spec } }]]) assert.equal((await call(api + p, o)).status, 404, `stranger reached ${p}`);
token = mine;

if (process.argv.includes("--ai")) {
  // the stores do not depend on each other, so they are made at the same time
  await Promise.all([
    { brief: "Small-batch hot sauce maker from Austin, bold and fun" },
    { brief: "Handmade silver jewellery, quiet luxury, one collection", voice: "Luxurious" },
    { brief: "Coffee roaster with a monthly subscription", template: "coffee", language: "es" },
  ].map(async (o) => {
    const s = (await ok("/platform/storefronts", { json: o })).storefront, at = `/platform/storefronts/${s.slug}`;
    console.log("AI:", s.slug, "| style", s.spec.theme.preset, "| language", s.spec.site.lang, s.spec.labels.addToCart, "| sections", s.spec.sections.map((x) => `${x.type}:${x.variant}`).join(" "), "| pages", s.spec.pages.map((p) => p.slug).join(","));
    const tpl = catalog.templates.find((t) => t.preset === s.spec.theme.preset && t.home[0].variant === s.spec.sections[0].variant);
    assert(tpl && (!o.template || tpl.id === o.template), "the home page did not get its template's layouts");
    await page(`/s/${s.slug}`);
    if (o.voice) {
      const edited = await ok(`${at}/chat`, { json: { message: "Give all buttons a two colour gradient with round corners, and remove the announcement bar." } });
      const after = (await ok(at)).storefront.draft;
      console.log("chat:", edited.message, "| button style", JSON.stringify(after.styles.button), "| announcement", JSON.stringify(after.announcement));
    } else {
      const first = s.spec.sections[0];
      const [rewrite, added, made] = [await ok(`${at}/write`, { json: { section: first.id, request: "Shorter and funnier" } }), await ok(`${at}/write`, { json: { request: "How it is made, in 4 steps" } }), await ok(`${at}/write`, { json: { kind: "page", request: "How to store our products" } })];
      const after = (await ok(at)).storefront.draft;
      assert.equal(rewrite.section, first.id);
      assert.equal(after.sections.length, s.spec.sections.length + 1);
      assert(after.sections.some((x) => x.id === added.section) && after.pages.some((p) => p.slug === made.page));
      console.log("write:", JSON.stringify(first.headline), "->", JSON.stringify(after.sections[0].headline), "| added", after.sections.at(-1).type, "| page", made.page);
      await page(`/s/${(await ok(at)).storefront.preview_slug}/pages/${made.page}`);
    }
    await ok(at, { method: "DELETE" });
  }));
}
// guessing a password stops after a few tries
const guess = [];
for (let i = 0; i < 12; i++) guess.push((await call("/platform/auth/login", { json: { email: `guess-${email}`, password: "wrong" } })).status);
assert.deepEqual([guess[0], guess.at(-1)], [401, 429]);

if (process.argv.includes("--keep")) console.log(`kept: ${WEB}/storefronts/${slug}/design  (${email} / design-test-pass)`);
else await ok(api, { method: "DELETE" });
console.log("design end-to-end ok");
