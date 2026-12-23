"use client";
import { useState } from "react";
import { Button, DropdownMenu, Input, Switch, Textarea } from "@medusajs/ui";
import {
  BarsThree, BellAlert, ChartBar, ChatBubbleLeftRight, ChevronRightMini, Component, DocumentText, Envelope, EyeSlash, Folder, House, LayoutBottom, MagnifyingGlass, Plus, ShoppingBag, ShoppingCart, SquareTwoStack, Tag, Trash, Window,
} from "@medusajs/icons";
import type { Section, Spec } from "@/lib/spec";
import { Block, Hint, RowMenu, cx, rowClass, type Glyph } from "./ui";
import { AddSection, ICON, sectionMenu } from "./Layers";
import { Title } from "./Inspector";
import { AskAi, type Write } from "./Ai";
import { contentOf, make, newId, summary } from "./sections";
import { DraftInput, Field, ImageField, LinkInput, LinkPick, Links, Pick, Value, type Catalog } from "./fields";

// Pages the store fills by itself, and the words on them a merchant can change.
export const STORE_PAGES: Record<string, { name: string; icon: Glyph; note: string; words: [string, string][] }> = {
  "/products": { name: "Shop", icon: ShoppingBag, note: "Lists all your products", words: [["shopTitle", "Page title"], ["viewAll", "Link to all products"], ["view", "Button on product cards"], ["newBadge", "Badge on new products"]] },
  "/collections": { name: "Collections", icon: Folder, note: "Lists your collections", words: [["collectionsTitle", "Page title"]] },
  "/p": { name: "Product page", icon: Tag, note: "Same words on every product", words: [["addToCart", "Buy button"], ["soldOut", "When sold out"], ["details", "Details title"], ["shipping", "Shipping title"], ["shippingText", "Shipping note"], ["returns", "Returns title"], ["returnsText", "Returns note"], ["related", "Title above similar products"]] },
  "/search": { name: "Search", icon: MagnifyingGlass, note: "Shows search results", words: [["searchTitle", "Page title"]] },
  "/cart": { name: "Cart", icon: ShoppingCart, note: "What a shopper is buying", words: [["cartTitle", "Page title"]] },
};
const SOCIAL: [string, string][] = [["instagram", "Instagram"], ["facebook", "Facebook"], ["x", "X"], ["youtube", "YouTube"], ["tiktok", "TikTok"], ["pinterest", "Pinterest"], ["linkedin", "LinkedIn"]];
const text = (title: string, body: string) => ({ id: newId(), type: "text", variant: "plain", tone: "page", title, body }) as Section;
const TEMPLATES: Record<string, (c: Catalog) => Section[]> = {
  "About us": () => [text("About us", "Tell your customers who you are and why you started.")],
  "Contact": () => [{ id: newId(), type: "contact", variant: "split", tone: "page", title: "Get in touch", text: "Send us a message.", email: "", phone: "", address: "", hours: "" } as Section],
  "FAQ": () => [{ id: newId(), type: "faq", variant: "accordion", tone: "page", title: "Questions", items: [{ q: "How long does delivery take?", a: "Write your answer." }] } as Section],
  "Shipping": () => [text("Shipping", "How and when you send orders.")],
  "Returns": () => [text("Returns", "How shoppers can return something.")],
  "Privacy": () => [text("Privacy policy", "What you collect and why.")],
  "Our team": (c) => [make(c, "team"), make(c, "timeline")],
  "Our shops": (c) => [make(c, "locations"), make(c, "map")],
  "Size guide": (c) => [make(c, "table")],
  "Lookbook": (c) => [make(c, "lookbook"), make(c, "gallery")],
  "Plans": (c) => [make(c, "pricing"), make(c, "faq")],
  "Sale": (c) => [make(c, "countdown"), make(c, "products")],
  "Empty page": () => [text("New page", "Write something here.")],
};
const toSlug = (title: string, taken: string[]) => {
  const base = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 36);
  const stem = base.length >= 2 ? base : "page";
  let slug = stem;
  for (let i = 2; taken.includes(slug); i++) slug = `${stem}-${i}`;
  return slug;
};
const count = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;
const Toggle = ({ label, on, set }: { label: string; on: boolean; set: (v: boolean) => void }) => <label className="flex min-h-8 cursor-pointer items-center justify-between gap-3 text-[13px]">{label}<Switch size="small" checked={on} onCheckedChange={set} /></label>;

type Common = { spec: Spec; change: (s: Spec) => void; page: string };

// Left: everything on the site that can be written, grouped by where it appears.
export function CmsNav({ spec, change, page, area, openPage, openArea, catalog, write }: Common & { catalog: Catalog; write: Write; area: string; openPage: (path: string) => void; openArea: (a: string) => void }) {
  const { site } = spec;
  const [asking, setAsking] = useState(false);
  const row = (key: string, name: string, Mark: Glyph, on: boolean, act: () => void, detail?: string, menu?: React.ReactNode) => (
    <div key={key} className={cx("group flex items-center rounded-md", on ? "bg-ui-bg-highlight" : "hover:bg-ui-bg-base-hover")}>
      <button type="button" aria-current={on || undefined} onClick={act} className={cx(rowClass, on && "text-ui-fg-interactive")}>
        <Mark className={cx("shrink-0", !on && "text-ui-fg-muted")} /><span className={cx("truncate", on && "font-medium")}>{name}</span>
        {detail && <span className="ml-auto shrink-0 text-xs text-ui-fg-muted">{detail}</span>}
      </button>
      {menu}
    </div>
  );
  const at = (path: string) => area === "page" && page === path;
  const place = (key: string, name: string, Mark: Glyph, detail?: string) => row(key, name, Mark, area === key, () => openArea(key), detail);
  const add = (title: string, sections: Section[]) => {
    const slug = toSlug(title, spec.pages.map((p) => p.slug));
    change({ ...spec, pages: [...spec.pages, { slug, title, description: "", sections }] });
    openPage(`/pages/${slug}`);
  };
  const caption = "px-2 pb-1 pt-4 text-xs text-ui-fg-muted";
  return (
    <nav aria-label="Content" className="flex flex-col px-2 pb-4">
      <h3 className={caption}>Pages</h3>
      {row("home", "Home", House, at(""), () => openPage(""))}
      {spec.pages.map((p) => {
        const path = `/pages/${p.slug}`;
        return row(path, p.title, DocumentText, at(path), () => openPage(path), undefined, <RowMenu quiet={!at(path)} label={p.title} items={[
          ["Duplicate", SquareTwoStack, () => add(`${p.title} copy`, p.sections.map((s) => ({ ...structuredClone(s), id: newId() })))],
          null,
          ["Delete", Trash, () => { change({ ...spec, pages: spec.pages.filter((o) => o !== p) }); if (page === path) openPage(""); }],
        ]} />);
      })}
      <DropdownMenu>
        <DropdownMenu.Trigger asChild><button type="button" className={cx(rowClass, "font-medium text-ui-fg-interactive hover:bg-ui-bg-base-hover")}><Plus className="shrink-0" />New page</button></DropdownMenu.Trigger>
        <DropdownMenu.Content align="start"><DropdownMenu.Item onClick={() => setAsking(true)}>Write one with AI</DropdownMenu.Item><DropdownMenu.Separator />{Object.entries(TEMPLATES).map(([t, build]) => <DropdownMenu.Item key={t} onClick={() => add(t === "Empty page" ? "New page" : t, build(catalog))}>{t}</DropdownMenu.Item>)}</DropdownMenu.Content>
      </DropdownMenu>
      {asking && <div className="p-2"><AskAi label="Describe the page" placeholder="Describe the page, such as: how we choose our coffee farms" button="Write page" send={async (request) => { const ok = await write({ kind: "page", request }); if (ok) setAsking(false); return ok; }} /></div>}
      <h3 className={caption}>Store pages</h3>
      {Object.entries(STORE_PAGES).map(([path, s]) => row(path, s.name, s.icon, at(path), () => openPage(path)))}
      <h3 className={caption}>On every page</h3>
      {place("brand", "Logo and name", Window)}
      {place("announcement", "Announcement bar", BellAlert, spec.announcement ? undefined : "Off")}
      {place("menu", "Menu", BarsThree, spec.nav.length ? count(spec.nav.length, "link") : undefined)}
      {place("footer", "Footer", LayoutBottom)}
      <h3 className={caption}>Reach and visitors</h3>
      {place("seo", "Google and sharing", MagnifyingGlass)}
      {place("social", "Social and chat", ChatBubbleLeftRight)}
      {place("popup", "Newsletter popup", Envelope, site.popup.on ? "On" : "Off")}
      {place("tracking", "Cookies and tracking", ChartBar)}
    </nav>
  );
}

// Right: the form for whatever is chosen on the left or clicked on the page.
export function CmsPanel(props: Common & { catalog: Catalog; slug: string; area: string; openId?: string; setOpenId: (id?: string) => void; onDesign: (sectionId: string) => void; write: Write }) {
  const { spec, change, slug, area, page, catalog } = props;
  const { site } = spec;
  const up = (patch: Partial<Spec>) => change({ ...spec, ...patch });
  const brand = (patch: Partial<Spec["brand"]>) => up({ brand: { ...spec.brand, ...patch } });
  const footer = (patch: Partial<Spec["footer"]>) => up({ footer: { ...spec.footer, ...patch } });
  const setSite = (patch: Partial<Spec["site"]>) => up({ site: { ...site, ...patch } });
  const popup = (patch: Partial<Spec["site"]["popup"]>) => setSite({ popup: { ...site.popup, ...patch } });
  const word = (k: string, label: string) => <Field key={k} label={label}><Textarea rows={1} className="min-h-8 text-[13px] [field-sizing:content]" value={spec.labels[k] ?? ""} placeholder={catalog.labels[k]} onChange={(e) => up({ labels: { ...spec.labels, [k]: e.target.value } })} /></Field>;

  if (area === "brand") return (
    <>
      <Title name="Logo and name" note="Shown at the top and bottom of every page" />
      <Block title="Name" fixed>
        <Field label="Store name"><Input size="small" value={spec.name} onChange={(e) => up({ name: e.target.value })} /></Field>
        <Field label="Short line about the store"><Textarea rows={1} className="min-h-8 text-[13px] [field-sizing:content]" value={spec.tagline} onChange={(e) => up({ tagline: e.target.value })} /></Field>
        <Field label="Language"><Pick label="Language" value={site.lang} options={catalog.languages} onChange={(lang) => setSite({ lang })} /></Field>
        <Hint>AI writes new text in this language. Text you already have stays as it is.</Hint>
      </Block>
      <Block title="Logo" fixed>
        <ImageField label="Picture" slug={slug} value={spec.brand.logo} onChange={(logo) => brand({ logo })} />
        {spec.brand.logo && (
          <>
            <Field label={`Size: ${spec.brand.logoHeight} px`}><input type="range" aria-label="Logo size" min={16} max={96} value={spec.brand.logoHeight} onChange={(e) => brand({ logoHeight: Number(e.target.value) })} /></Field>
            <Toggle label="Show the name next to it" on={spec.brand.showName} set={(showName) => brand({ showName })} />
          </>
        )}
      </Block>
    </>
  );
  if (area === "announcement") return (
    <>
      <Title name="Announcement bar" note="The thin bar at the very top" />
      <Block title="Message" fixed>
        <Field label="Text"><Textarea rows={2} className="text-[13px] [field-sizing:content]" placeholder="Leave empty to hide the bar" value={spec.announcement} onChange={(e) => up({ announcement: e.target.value })} /></Field>
        <Field label="Goes to"><LinkPick empty="Nowhere" pages={spec.pages} value={site.announcementHref} set={(announcementHref) => setSite({ announcementHref })} /></Field>
      </Block>
    </>
  );
  if (area === "menu") return (
    <>
      <Title name="Menu" note="The links at the top of your site" />
      <Block title="Links" fixed>
        {!spec.nav.length && <Hint>With no links here, the menu shows Shop and Collections.</Hint>}
        <Links list={spec.nav} pages={spec.pages} set={(nav) => up({ nav })} />
      </Block>
    </>
  );
  if (area === "footer") return (
    <>
      <Title name="Footer" note="The bottom of every page" />
      {spec.footer.columns.map((c, i) => {
        const column = (patch: object) => footer({ columns: spec.footer.columns.map((o, j) => (j === i ? { ...o, ...patch } : o)) });
        return (
          <Block key={i} title={c.title || "Links"} open={false} summary={count(c.links.length, "link")}>
            <Field label="Column title"><Input size="small" value={c.title} onChange={(e) => column({ title: e.target.value })} /></Field>
            <Links list={c.links} pages={spec.pages} set={(links) => column({ links })} />
            <button type="button" className="self-start text-xs text-ui-fg-muted hover:text-ui-fg-error" onClick={() => footer({ columns: spec.footer.columns.filter((_, j) => j !== i) })}>Delete this column</button>
          </Block>
        );
      })}
      {spec.footer.columns.length < 5 && <div className="border-b border-ui-border-base p-4"><Button size="small" variant="secondary" className="w-full" onClick={() => footer({ columns: [...spec.footer.columns, { title: "More", links: [] }] })}>Add link column</Button></div>}
      <Block title="Bottom line" fixed>
        <Field label="Small print"><Textarea rows={2} className="text-[13px] [field-sizing:content]" placeholder={`© ${new Date().getFullYear()} ${spec.name}. All rights reserved.`} value={spec.footer.text} onChange={(e) => footer({ text: e.target.value })} /></Field>
        {word("footerNote", "Note beside it")}
      </Block>
    </>
  );
  if (area === "seo") return (
    <>
      <Title name="Google and sharing" note="How your site looks outside your site" />
      <Block title="Search results" fixed>
        <div className="rounded-md bg-ui-bg-subtle p-3"><div className="truncate text-sm text-ui-fg-interactive">{site.seoTitle || spec.name}</div><div className="line-clamp-2 text-xs text-ui-fg-subtle">{site.seoDescription || spec.tagline || "Add a description below."}</div></div>
        <Field label="Title"><Input size="small" value={site.seoTitle} placeholder={spec.name} onChange={(e) => setSite({ seoTitle: e.target.value })} /></Field>
        <Field label="Description"><Textarea rows={3} className="text-[13px] [field-sizing:content]" value={site.seoDescription} placeholder={spec.tagline} onChange={(e) => setSite({ seoDescription: e.target.value })} /></Field>
      </Block>
      <Block title="Pictures" fixed>
        <ImageField label="When your link is shared" slug={slug} value={site.shareImage} onChange={(shareImage) => setSite({ shareImage })} />
        <ImageField label="Browser tab icon" slug={slug} value={site.favicon} onChange={(favicon) => setSite({ favicon })} />
      </Block>
    </>
  );
  if (area === "social") return (
    <>
      <Title name="Social and chat" note="Empty ones stay hidden" />
      <Block title="Links in the footer" fixed>{SOCIAL.map(([k, l]) => <Field key={k} label={l}><LinkInput value={site.social[k] ?? ""} set={(v) => setSite({ social: { ...site.social, [k]: v } })} /></Field>)}</Block>
      <Block title="Floating buttons" fixed>
        <Field label="WhatsApp number, with country code"><DraftInput placeholder="+1 555 000 1234" value={site.whatsapp} ok={(v) => /^\+?[0-9 ]{6,20}$/.test(v)} hint="Use digits and spaces only, such as +1 555 000 1234." set={(whatsapp) => setSite({ whatsapp })} /></Field>
        <Toggle label="Back to top button" on={site.backToTop} set={(backToTop) => setSite({ backToTop })} />
      </Block>
    </>
  );
  if (area === "popup") return (
    <>
      <Title name="Newsletter popup" note="Opens once per visit, after 4 seconds" />
      <Block title="Popup" fixed>
        <Toggle label="Show on the live site" on={site.popup.on} set={(on) => popup({ on })} />
        {site.popup.on && (
          <>
            <ImageField label="Picture" slug={slug} value={site.popup.image} onChange={(image) => popup({ image })} />
            <Field label="Title"><Input size="small" placeholder="Stay in touch" value={site.popup.title} onChange={(e) => popup({ title: e.target.value })} /></Field>
            <Field label="Text"><Textarea rows={2} className="text-[13px] [field-sizing:content]" value={site.popup.text} onChange={(e) => popup({ text: e.target.value })} /></Field>
            <Field label="Button text"><Input size="small" placeholder="Subscribe" value={site.popup.button} onChange={(e) => popup({ button: e.target.value })} /></Field>
            <Hint>It does not open in this preview.</Hint>
          </>
        )}
      </Block>
    </>
  );
  if (area === "tracking") return (
    <>
      <Title name="Cookies and tracking" note="Works on your live site after you publish" />
      <Block title="Cookie notice" fixed>
        <Toggle label="Ask shoppers first" on={site.cookie.on} set={(on) => setSite({ cookie: { ...site.cookie, on } })} />
        {site.cookie.on && <Field label="Text"><Textarea rows={2} className="text-[13px] [field-sizing:content]" placeholder="We use cookies to understand how our shop is used." value={site.cookie.text} onChange={(e) => setSite({ cookie: { ...site.cookie, text: e.target.value } })} /></Field>}
        <Hint>{site.cookie.on ? "Tracking starts only after a shopper accepts." : "Tracking starts without asking."}</Hint>
      </Block>
      <Block title="Tracking" fixed>
        <Field label="Google Analytics ID"><DraftInput placeholder="G-XXXXXXXXXX" value={site.gaId} ok={(v) => /^G-[A-Z0-9]{4,20}$/.test(v)} hint="It starts with G- and is in your Google Analytics settings." set={(gaId) => setSite({ gaId })} /></Field>
        <Field label="Meta Pixel ID"><DraftInput placeholder="123456789012345" value={site.pixelId} ok={(v) => /^[0-9]{6,20}$/.test(v)} hint="Numbers only. Find it in Meta Events Manager." set={(pixelId) => setSite({ pixelId })} /></Field>
      </Block>
    </>
  );
  const store = STORE_PAGES[page];
  if (store) return (
    <>
      <Title name={store.name} note={store.note} />
      <Block title="Words on this page" fixed>{store.words.map(([k, l]) => word(k, l))}</Block>
    </>
  );
  if (page && !spec.pages.some((p) => `/pages/${p.slug}` === page)) return <Title name="Nothing to edit here" note="Choose something on the left" />;
  return <PagePanel key={page} {...props} />;
}

function PagePanel({ spec, change, catalog, slug, page, openId, setOpenId, onDesign, write }: React.ComponentProps<typeof CmsPanel>) {
  const [adding, setAdding] = useState(false);
  const pg = spec.pages.find((p) => `/pages/${p.slug}` === page);
  const list = pg ? pg.sections : spec.sections;
  const set = (l: Section[]) => change(pg ? { ...spec, pages: spec.pages.map((p) => (p === pg ? { ...p, sections: l } : p)) } : { ...spec, sections: l });
  const meta = (patch: object) => change({ ...spec, pages: spec.pages.map((p) => (p === pg ? { ...p, ...patch } : p)) });
  const name = (s: Section) => catalog.sections[s.type]?.label ?? s.type;
  const s = list.find((x) => x.id === openId);
  if (s) return (
    <>
      <Title name={name(s)} note={pg ? pg.title : "Home"} back={() => setOpenId()} />
      <div className="flex flex-col gap-3 border-b border-ui-border-base p-4">{contentOf(s).map(([k, v]) => <Value key={`${s.id} ${k}`} slug={slug} pages={spec.pages} k={k} v={v} set={(x) => set(list.map((o) => (o === s ? { ...s, [k]: x } : o)))} />)}
        <AskAi label="Ask AI about this section" placeholder="Ask AI, such as: shorter and more playful" button="Change with AI" send={(request) => write({ section: s.id, request })} />
      </div>
      <button type="button" onClick={() => onDesign(s.id)} className="flex h-11 w-full items-center justify-between border-b border-ui-border-base px-4 text-left text-[13px] font-medium hover:bg-ui-bg-base-hover">Change how it looks<ChevronRightMini className="text-ui-fg-muted" /></button>
    </>
  );
  // an empty menu shows Shop and Collections, so adding a page to it keeps those
  const nav = spec.nav.length ? spec.nav : [{ label: "Shop", href: "/products" }, { label: "Collections", href: "/collections" }];
  return (
    <>
      <Title name={pg ? pg.title : "Home"} note={pg ? page : "The first page shoppers see"} />
      {pg && (
        <Block title="Page" fixed>
          <Field label="Title"><Input size="small" value={pg.title} onChange={(e) => meta({ title: e.target.value })} /></Field>
          <Field label="Summary for Google"><Textarea rows={2} className="text-[13px] [field-sizing:content]" value={pg.description} onChange={(e) => meta({ description: e.target.value })} /></Field>
          <Toggle label="Show in the menu" on={spec.nav.some((l) => l.href === page)} set={(on) => change({ ...spec, nav: on ? [...nav, { label: pg.title, href: page }] : spec.nav.filter((l) => l.href !== page) })} />
        </Block>
      )}
      <Block title="Sections" fixed>
        <div className="-mx-2 flex flex-col">
          {list.map((x, i) => {
            const Mark = ICON[x.type] ?? Component;
            return (
              <div key={x.id} className="group flex items-center rounded-md hover:bg-ui-bg-base-hover">
                <button type="button" onClick={() => setOpenId(x.id)} className={cx(rowClass, x.hidden && "opacity-50")}>
                  <Mark className="shrink-0 text-ui-fg-muted" /><span className="shrink-0">{name(x)}</span><span className="truncate text-xs text-ui-fg-muted">{summary(x)}</span>
                </button>
                {x.hidden && <EyeSlash aria-label="Hidden" className="mr-1 shrink-0 text-ui-fg-muted" />}
                <RowMenu quiet label={name(x)} items={sectionMenu(list, i, set, !pg, setOpenId)} />
              </div>
            );
          })}
          <button type="button" onClick={() => setAdding(true)} className={cx(rowClass, "font-medium text-ui-fg-interactive hover:bg-ui-bg-base-hover")}><Plus className="shrink-0" />Add section</button>
        </div>
      </Block>
      {adding && <AddSection catalog={catalog} write={write} onClose={() => setAdding(false)} onAdd={(n) => { set([...list, n]); setOpenId(n.id); setAdding(false); }} />}
    </>
  );
}
