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

const email = `design-${Date.now()}@example.test`;
token = (await ok("/platform/auth/signup", { json: { email, name: "Design test", password: "design-test-pass" } })).token;
const { storefront } = await ok("/platform/storefronts", { json: { name: `Design check ${Date.now()}`, sample: true } });
const slug = storefront.slug, api = `/platform/storefronts/${slug}`, draft = storefront.preview_slug;
const published = await page(`/s/${slug}`);
const catalog = await ok("/platform/design");

const items = { items: [{ icon: "star", title: "A", text: "a", quote: "q", name: "n", value: "1", label: "l", caption: "c", q: "q", a: "a" }, { icon: "gift", title: "B", text: "b", quote: "q2", name: "n2", value: "2", label: "l2", caption: "c2", q: "q2", a: "a2" }] };
const spec = storefront.spec;
spec.announcement = "Free shipping this week";
spec.sections = Object.keys(catalog.sections).map((type, i) => ({ type, id: `t${i}`, title: `T ${type}`, headline: "Headline", text: "Text", body: "Body", ...items }));
spec.pages = [{ slug: "about", title: "About", sections: [{ type: "text", title: "About", body: "Hello" }] }];
const most = Math.max(...[...Object.values(catalog.layouts), ...Object.values(catalog.sections)].map((c) => c.variants.length));
for (let i = 0; i < most; i++) {
  const nth = (c) => c.variants[i % c.variants.length][0];
  spec.layout = Object.fromEntries(Object.entries(catalog.layouts).map(([k, c]) => [k, nth(c)]));
  spec.sections = spec.sections.map((s) => ({ ...s, variant: nth(catalog.sections[s.type]), tone: catalog.tones[i % catalog.tones.length] }));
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

const styles = (await ok(`${api}/shuffle`, { json: { preset: "luxe" } })).spec;
assert.equal(styles.theme.preset, "luxe");
assert((await ok(`${api}/shuffle`, { json: { what: "all" } })).spec.sections.length);
await page(`/s/${draft}`);
assert((await ok(`${api}/versions`)).versions.length > 3);

// another account cannot touch it
const mine = token;
token = (await ok("/platform/auth/signup", { json: { email: `x-${email}`, name: "Other", password: "design-test-pass" } })).token;
for (const [p, o] of [["/media", { json: { data: "" } }], ["/shuffle", { json: {} }], ["/publish", { json: {} }], ["/versions", { json: { save: "x" } }], ["", { method: "PATCH", json: { spec } }]]) assert.equal((await call(api + p, o)).status, 404, `stranger reached ${p}`);
token = mine;

if (process.argv.includes("--ai")) {
  for (const brief of ["Small-batch hot sauce maker from Austin, bold and fun", "Handmade silver jewellery, quiet luxury, one collection"]) {
    const s = (await ok("/platform/storefronts", { json: { brief } })).storefront;
    console.log("AI:", s.slug, "| style", s.spec.theme.preset, "| header", s.spec.layout.header, "| sections", s.spec.sections.map((x) => `${x.type}:${x.variant}`).join(" "), "| pages", s.spec.pages.map((p) => p.slug).join(","));
    await page(`/s/${s.slug}`);
    const edited = await ok(`/platform/storefronts/${s.slug}/chat`, { json: { message: "Give all buttons a two colour gradient with round corners, and remove the announcement bar." } });
    const after = (await ok(`/platform/storefronts/${s.slug}`)).storefront.draft;
    console.log("chat:", edited.message, "| button style", JSON.stringify(after.styles.button), "| announcement", JSON.stringify(after.announcement));
  }
}
if (process.argv.includes("--keep")) console.log(`kept: ${WEB}/storefronts/${slug}/design  (${email} / design-test-pass)`);
else await ok(api, { method: "DELETE" });
console.log("design end-to-end ok");
