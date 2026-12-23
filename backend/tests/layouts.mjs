// Layouts made on request, through the running stack. node tests/layouts.mjs   (--ai also asks the AI for real ones)
import assert from "node:assert/strict";
const API = process.env.API_URL || "http://localhost:9000", WEB = process.env.WEB_URL || "http://localhost:3000";
let token;
const call = async (path, o = {}) => {
  const r = await fetch(API + path, { method: o.method ?? (o.json ? "POST" : "GET"), headers: { "content-type": "application/json", ...(token && { authorization: `Bearer ${token}` }) }, body: o.json && JSON.stringify(o.json) });
  return { status: r.status, body: await r.json().catch(() => null) };
};
const ok = async (path, o) => { const r = await call(path, o); assert.equal(r.status, 200, `${path} -> ${r.status} ${JSON.stringify(r.body)}`); return r.body; };
const page = async (path) => { const r = await fetch(WEB + path), html = (await r.text()).replace(/<!-- -->/g, ""); assert.equal(r.status, 200, path); assert(!/__next_error__|Application error/.test(html), `${path} crashed`); return html; };
const signup = async () => (await ok("/platform/auth/signup", { json: { email: `layouts-${crypto.randomUUID().slice(0, 13)}@example.test`, name: "Layouts", password: "layouts-test-pass" } })).token;

token = await signup();
const { storefront } = await ok("/platform/storefronts", { json: { name: "Layout check", sample: true } });
const api = `/platform/storefronts/${storefront.slug}`, draft = `/s/${storefront.preview_slug}`;

// one new layout for every kind of thing: content, products, working pieces, and the parts every page has
const T = (text, cls) => ({ tag: "p", class: cls, text });
const custom = {
  cl_quote1: { name: "Quote", of: "quote", tree: [{ class: "shell", tone: "primary", kids: [T("{text}", "big"), T("{name} — {role}")] }], rules: [{ on: ".big", base: { "font-size": "47px" }, mobile: { "font-size": "23px" } }] },
  cl_steps1: { name: "Steps", of: "steps", tree: [T("{title}"), T("{subtitle}", "sub"), { each: "items", class: "step", kids: [{ use: "icon", text: "{item.icon}" }, T("{item.n}. {item.title}"), T("{item.text}")] }], rules: [] },
  cl_prods1: { name: "Products", of: "products", tree: [T("{title}"), T("{subtitle}"), { each: "products", class: "row", kids: [{ use: "productCard" }] }, { use: "button", text: "{viewAll}", href: "{viewAllHref}" }], rules: [], full: true },
  cl_news11: { name: "News", of: "newsletter", tree: [T("{title}"), T("{text}"), { class: "form", use: "signup" }], rules: [] },
  cl_card11: { name: "Card", of: "card", tree: [T("{price}", "price"), T("{title}", "name"), { img: "{image}", class: "pic" }], rules: [{ on: ".pic", base: { "aspect-ratio": "3 / 7", "border-radius": "33px" } }] },
  cl_head11: { name: "Header", of: "header", tree: [{ class: "bar", kids: ["burger", "logo", "menu", "cart"].map((use) => ({ use })) }], rules: [] },
  cl_foot11: { name: "Footer", of: "footer", tree: [{ use: "legal" }, { use: "links" }, { use: "logo" }], rules: [] },
  cl_page11: { name: "Product page", of: "productPage", tree: [{ use: "buy", class: "first" }, T("{title}"), T("{price}"), { use: "gallery" }], rules: [] },
  cl_btn111: { name: "Buttons", of: "button", base: "pill", rules: [{ on: "", base: { "padding-inline": "77px" } }] },
};
const items = [{ icon: "star", title: "Pick", text: "Choose one" }, { icon: "truck", title: "Wait", text: "We send it" }];
const spec = {
  ...storefront.spec, custom, mine: { card: "cl_card11", header: "cl_head11", footer: "cl_foot11", productPage: "cl_page11", button: "cl_btn111" },
  sections: [{ type: "quote", id: "q", text: "Lovely things", name: "Ann", role: "", mine: "cl_quote1" }, { type: "steps", id: "st", title: "How", items, mine: "cl_steps1" }, { type: "products", id: "p", title: "Goods", mine: "cl_prods1" }, { type: "newsletter", id: "n", title: "News", buttonLabel: "Join us", mine: "cl_news11" }],
};
const saved = (await ok(api, { method: "PATCH", json: { spec } })).storefront.draft;
assert.deepEqual(Object.keys(saved.custom).sort(), Object.keys(custom).sort());
const home = await page(draft), product = await page(`${draft}/p/sample-1`);
for (const part of ['class="m-big">Lovely things', 'data-tone="primary"', ".m-big{font-size:47px !important}", "2. Wait", "We send it", 'class="pc" data-c="productCard" data-v="mine"', "m-pic", 'class="hd-mine"', "Join us", 'data-v="mine" data-tone=', "padding-inline:77px !important", "aspect-ratio:3 / 7 !important"]) assert(home.includes(part), `missing on the home page: ${part}`);
assert(!home.includes("33px"), "a layout carries no looks");
assert(!home.includes('class="m-sub"'), "an empty line takes no room");
assert(product.includes('data-c="productPage" data-v="mine"') && product.indexOf("m-first") < product.indexOf('class="gal'), "the product page has its own order");
await Promise.all(["/products", "/search?q=a", "/collections", "/cart"].map((p) => page(draft + p)));

// choosing a built-in layout again lets go of the copy
const back = (await ok(api, { method: "PATCH", json: { spec: { ...saved, mine: {}, sections: saved.sections.map((s) => ({ ...s, mine: undefined })) } } })).storefront.draft;
assert.deepEqual(back.custom, {});
assert(!(await page(draft)).includes('data-v="mine"'));

const talk = [{ role: "user", content: "x" }];
for (const [json, status] of [[{}, 400], [{ talk }, 400], [{ talk: [{ role: "assistant", content: "x" }], part: "card" }, 400], [{ talk, part: "nope" }, 400], [{ talk, section: "gone" }, 404], [{ talk, part: "card", from: "cl_nothing" }, 404]]) assert.equal((await call(`${api}/layout`, { json })).status, status, JSON.stringify(json));
assert.equal((await call("/platform/layouts", { json: { id: "cl_nothing", name: "x" } })).status, 404);
const mine = token;
token = undefined;
assert.equal((await call("/platform/layouts")).status, 401);
token = await signup();
assert.equal((await call(`${api}/layout`, { json: { talk, part: "card" } })).status, 404);
const stranger = token;
token = mine;

if (process.argv.includes("--ai")) {
  // the page structure as the builder sends it
  const outline = "section.sx.sx-hero\n div.sf-wrap.hero\n  div.hero-media.art.art-gradient\n   img\n  div.hero-copy\n   span.eyebrow\n   h1\n   p.lead\n   div.hero-cta\n    a.sf-btn\n    a.sf-btn.ghost";
  // a conversation about one section, the way the page has it: every round goes on from the last version
  const start = async (sections, section, structure) => {
    const s = (await ok("/platform/storefronts", { json: { name: "AI layout", sample: true } })).storefront, at = `/platform/storefronts/${s.slug}`;
    await ok(at, { method: "PATCH", json: { spec: { ...s.spec, sections } } });
    const talk = []; let from;
    return {
      at, slug: s.slug, draft: async () => (await ok(at)).storefront.draft, preview: (id) => page(`/s/${s.preview_slug}${id ? `~${id}` : ""}`),
      say: async (content) => {
        const t = Date.now(); talk.push({ role: "user", content });
        const made = await ok(`${at}/layout`, { json: { section, from, outline: structure, talk } });
        talk.push({ role: "assistant", content: made.message }); from = made.id ?? from;
        console.log(`AI ${Math.round((Date.now() - t) / 1000)}s | ${content} -> ${made.how} ${made.base ?? ""} | ${made.message}`);
        return made;
      },
    };
  };
  const hero = [{ type: "hero", id: "h", headline: "Warm light", subheadline: "Candles poured by hand", ctaLabel: "Shop now" }];
  const reviews = [{ type: "testimonials", id: "t", title: "Loved", items: [{ quote: "So good", name: "Ann", role: "Baker" }, { quote: "Again!", name: "Bo", role: "Chef" }, { quote: "Yes", name: "Cy", role: "Host" }] }];
  await Promise.all([
    (async () => {
      const c = await start(hero, "h", outline), same = await c.say("Text on the left, image on the right");
      assert.deepEqual([same.how, same.base], ["same", "split"]);
      const looks = await c.say("Make the headline red and the button rounder");
      assert(looks.how === "answer" && /Save it, then change it/.test(looks.message), looks.message);
      // using a built-in layout saves nothing
      await ok("/platform/layouts", { json: { id: same.id, name: "x", use: c.slug } });
      const d = await c.draft();
      assert.deepEqual([d.sections[0].variant, d.sections[0].mine, d.custom], ["split", undefined, {}]);
    })(),
    (async () => {
      const c = await start(hero, "h", outline), before = await c.draft();
      const one = await c.say("Like text on image, but the headline is much larger, tilted 3 degrees and pushed to the bottom right"), html = await c.preview(one.id);
      assert(one.how === "restyle" && html.includes(`data-mine="${one.id}"`));
      const two = await c.say("Tilt it 8 degrees instead, and use a blue background");
      assert(two.id && two.id !== one.id && /save the layout first/.test(two.message) && !/blue/i.test(two.message), two.message);
      // trying changes nothing: not the draft, not the plain preview, not the account's layouts
      assert.deepEqual(await c.draft(), before);
      assert(!(await c.preview()).includes('data-mine="') && (await c.preview(one.id)).includes(`data-mine="${one.id}"`));
      assert(!(await ok("/platform/layouts")).layouts.some((l) => [one.id, two.id].includes(l.id)));
      assert(!(await page(`/s/${c.slug}`)).includes('data-mine="'));
      assert.equal((await ok("/platform/layouts", { json: { id: two.id, name: "Tilted", use: c.slug } })).layout.id, two.id);
      assert.equal((await c.draft()).sections[0].mine, two.id);
      // only this account has it
      assert((await ok("/platform/layouts")).layouts.some((l) => l.id === two.id && l.name === "Tilted" && l.part === "hero"));
      const asStranger = async (path, o) => { const r = await fetch(API + path, { method: o?.method ?? "GET", headers: { "content-type": "application/json", authorization: `Bearer ${stranger}` }, body: o?.json && JSON.stringify(o.json) }); return { status: r.status, body: await r.json() }; };
      assert.deepEqual((await asStranger("/platform/layouts")).body.layouts, []);
      assert.equal((await asStranger("/platform/layouts", { method: "POST", json: { id: two.id, name: "Mine now" } })).status, 404);
      await asStranger(`/platform/layouts/${two.id}`, { method: "DELETE" });
      // changing it later updates the same one; deleting it leaves the storefront as it is
      const three = await c.say("Put the text in the middle after all");
      assert(three.how !== "same", "refining threw earlier rounds away");
      assert.equal((await ok("/platform/layouts", { json: { id: three.id, name: "Tilted", replace: two.id } })).layout.id, two.id);
      await ok(`/platform/layouts/${two.id}`, { method: "DELETE" });
      assert((await c.preview()).includes(`data-mine="${two.id}"`));
    })(),
    (async () => {
      const c = await start(reviews, "t", "section.sx.sx-testimonials\n div.sf-wrap\n  div.sh\n   h2\n  div.it\n   div.it-track\n    figure.it-item.quote\n     div.stars\n     blockquote\n     figcaption\n      b\n      span");
      const made = await c.say("A numbered table of the reviews: the number, the name with the role under it, and the quote are separate columns, with one panel around everything and the title in a strip on top");
      const html = await c.preview(made.id);
      assert(made.how !== "same" && html.includes("So good") && html.includes("Chef"));
    })(),
  ]);
}
await ok(api, { method: "DELETE" });
console.log("layouts ok");
