import Link from "next/link";
import type { Section, Spec } from "@/lib/spec";
import type { Collection, Product } from "@/lib/medusa";
import { Icon } from "./icons";
import { resolveHref } from "./links";
import { ContactForm, NewsletterForm } from "./Forms";
import { ProductList } from "./ProductList";
import { ProductCard } from "./ProductCard";
import { priceOf, productBag } from "./product";
import AddToCart from "./AddToCart";
import { money } from "./format";
import { Tree } from "./Tree";
import { Compare, Countdown, Slides, TabBox, VideoBox } from "./Widgets";

export type Ctx = { slug: string; base: string; products: Product[]; collections: Collection[]; spec: Spec };

/* eslint-disable @next/next/no-img-element */
const Img = ({ src, alt = "" }: { src: string; alt?: string }) => <img src={src} alt={alt} loading="lazy" />;

function Cta({ label, href, ctx, ghost }: { label?: string; href?: string; ctx: Ctx; ghost?: boolean }) {
  const to = resolveHref(ctx.base, href || "/products", ctx.collections, ctx.spec.pages);
  return label && to ? <Link href={to} className={`sf-btn${ghost ? " ghost" : ""}`} data-c="button">{label}</Link> : null;
}

export function Heading({ title, text, more }: { title?: string; text?: string; more?: { href: string; label: string } }) {
  if (!title && !text) return null;
  return (
    <div className="sh" data-c="heading">
      {title && <h2 data-p="title">{title}</h2>}
      {text && <p data-p="text">{text}</p>}
      {more && <Link href={more.href} className="sh-more">{more.label}</Link>}
    </div>
  );
}

const lines = (t: unknown) => String(t ?? "").split("\n").map((l) => l.trim()).filter(Boolean);

// Every list of things (reviews, highlights, photos ...) shares one set of layouts.
function Items({ variant, children }: { variant: string; children: React.ReactNode[] }) {
  return (
    <div className="it" data-v={variant}>
      <div className="it-track">
        {children}
        {variant === "marquee" && <div className="it-copy" aria-hidden="true" inert>{children}</div>}
      </div>
    </div>
  );
}

// The pictures of a banner: its own image, else real products, else drawn art.
function HeroMedia({ s, ctx }: { s: Section; ctx: Ctx }) {
  const many = s.variant === "collage" || s.variant === "ribbon";
  // placeholder art has the product name drawn on it; a banner has its own words
  const plain = (src: string) => src.replace(/(\/public\/art\?h=\d+)&t=[^&]*/, "$1");
  const shots = s.image ? [s.image] : ctx.products.flatMap((p) => (p.thumbnail ? [plain(p.thumbnail)] : [])).slice(0, many ? 6 : 1);
  return (
    <div className={`hero-media art art-${s.style}`} data-p="media" data-n={shots.length}>
      {shots.map((src, i) => <Img key={i} src={src} />)}
    </div>
  );
}

// ---------- which products a section shows ----------
function chosen(s: Section, ctx: Ctx): Product[] {
  const col = s.collection ? ctx.collections.find((c) => c.title.toLowerCase() === s.collection.toLowerCase()) : null;
  const by = (a: Product, b: Product) => s.sort === "price-asc" ? a.price - b.price : s.sort === "price-desc" ? b.price - a.price : s.sort === "name" ? a.title.localeCompare(b.title) : 0;
  return ctx.products.filter((p) => (!col || p.collection?.id === col.id) && !(s.hideSoldOut && p.soldOut)).sort(by).slice(0, s.limit);
}
const featured = (s: Section, ctx: Ctx): Product | undefined => ctx.products.find((x) => x.title.toLowerCase() === String(s.product).toLowerCase()) ?? ctx.products[0];
function looks(s: Section, ctx: Ctx): Product[] {
  const named = s.items.flatMap((i: any) => ctx.products.find((p) => i.product && p.title.toLowerCase() === i.product.toLowerCase()) ?? []) as Product[];
  return [...new Map([...named, ...ctx.products].map((p) => [p.id, p])).values()].slice(0, s.items.length);
}
function RowsTable({ s }: { s: Section }) {
  const [head = [], ...rows] = lines(s.rows).map((l) => l.split("|").map((c) => c.trim()));
  const cell = (c = "") => (/^yes$/i.test(c) ? <span className="yes" role="img" aria-label="Yes">✓</span> : /^no$/i.test(c) ? <span className="muted" role="img" aria-label="No">–</span> : c);
  return (
    <div className="tbl" tabIndex={0} role="region" aria-label={s.title || "Table"}>
      <table>
        <thead><tr>{head.map((c, k) => <th key={k} scope="col">{c}</th>)}</tr></thead>
        <tbody>{rows.map((r, k) => <tr key={k}>{head.map((_, n) => (n ? <td key={n}>{cell(r[n])}</td> : <th key={n} scope="row">{r[0]}</th>))}</tr>)}</tbody>
      </table>
    </div>
  );
}
const MapBox = ({ s }: { s: Section }) => (s.address ? <iframe title={s.title || "Map"} loading="lazy" src={`https://www.google.com/maps?q=${encodeURIComponent(s.address)}&output=embed`} /> : <div className="media-empty">Add an address to show the map</div>);

// What a layout made on request can show for this section (the backend's list: backend/src/generation/custom.ts).
function partFor(s: Section, ctx: Ctx) {
  const { base, slug, spec } = ctx, words = spec.labels;
  const products = () => s.type === "products" ? chosen(s, ctx) : s.type === "lookbook" ? looks(s, ctx) : s.type === "hero" ? ctx.products.slice(0, 8) : [];
  const p = s.type === "featured" ? featured(s, ctx) : undefined;
  const col = s.type === "products" && s.collection ? ctx.collections.find((c) => c.title.toLowerCase() === s.collection.toLowerCase()) : undefined;
  const list = products();
  return {
    bag: { ...s, viewAll: words.viewAll, viewAllHref: col ? `/collections/${col.handle}` : "/products", ...(p && { name: p.title, price: priceOf(p), description: p.description, picture: s.image || p.thumbnail, href: `/p/${p.handle}` }) },
    lists: {
      items: (s.items ?? []) as Record<string, any>[],
      products: list.map((x) => productBag(x, words, `/p/${x.handle}`)),
      collections: ctx.collections.map((c) => ({ title: c.title, image: ctx.products.find((x) => x.collection?.id === c.id)?.thumbnail, href: `/collections/${c.handle}` })),
    },
    blocks: {
      productCard: (item?: Record<string, any>) => { const x = list.find((y) => y.id === item?.id); return x && <ProductCard p={x} base={base} variant={s.card || spec.layout.card} words={words} />; },
      buy: () => p && <AddToCart key={p.id} slug={slug} variants={p.variants} label={words.addToCart} soldOut={words.soldOut} />,
      signup: () => <NewsletterForm slug={slug} label={s.buttonLabel} />, form: () => <ContactForm slug={slug} />, timer: () => <Countdown end={s.end} />,
      video: () => <div className="media-frame"><VideoBox src={s.video} title={s.title} /></div>, map: () => <div className="media-frame"><MapBox s={s} /></div>,
      compare: () => <div className="media-frame"><Compare before={s.before} after={s.after} labels={[s.beforeLabel, s.afterLabel]} /></div>,
      table: () => <RowsTable s={s} />, tabs: () => <TabBox items={s.items} />, slides: (_: unknown, kids: React.ReactNode[]) => <Slides count={kids.length}>{kids}</Slides>,
    },
    to: (href: string) => resolveHref(base, href, ctx.collections, spec.pages),
  };
}

export function RenderSection({ s, ctx }: { s: Section; ctx: Ctx }) {
  const made = s.mine ? ctx.spec.custom?.[s.mine] : undefined;
  const onMedia = s.type === "hero" && ["overlay", "bleed", "corner"].includes(s.variant);
  return (
    <section id={`s-${s.id}`} className={`sx sx-${s.type}`} data-v={made?.tree ? "mine" : s.variant} data-mine={made && s.mine} data-tone={s.tone} data-pic={ctx.spec.styles[`section:${s.id}`]?.base?.["background-image"] ? "" : undefined} data-show={s.show} data-anim={s.anim}
      data-pad={s.pad} data-wide={s.wide} data-align={s.align} data-height={s.height} data-edge={s.edge} data-texture={s.texture}>
      {s.anchor && <span id={s.anchor} className="sx-anchor" />}
      {made?.tree ? <div className={made.full ? undefined : "sf-wrap"}><Tree nodes={made.tree} part={partFor(s, ctx)} /></div> : <Body s={s} ctx={ctx} onMedia={onMedia} />}
    </section>
  );
}

function Body({ s, ctx, onMedia }: { s: Section; ctx: Ctx; onMedia: boolean }) {
  const { base, slug, spec } = ctx;
  const words = spec.labels;
  switch (s.type) {
    case "hero":
      return (
        <div className="sf-wrap hero">
          <HeroMedia s={s} ctx={ctx} />
          <div className="hero-copy" {...(onMedia ? { "data-tone": "media" } : s.variant === "panel" && { "data-tone": "primary" })}>
            {s.eyebrow && <span className="eyebrow" data-p="eyebrow">{s.eyebrow}</span>}
            <h1 data-p="title">{s.headline}</h1>
            {s.subheadline && <p className="lead" data-p="text">{s.subheadline}</p>}
            <div className="hero-cta"><Cta label={s.ctaLabel} href={s.ctaHref} ctx={ctx} /><Cta label={s.ctaLabel2} href={s.ctaHref2} ctx={ctx} ghost /></div>
          </div>
        </div>
      );
    case "products": {
      const col = s.collection ? ctx.collections.find((c) => c.title.toLowerCase() === s.collection.toLowerCase()) : null;
      const list = chosen(s, ctx);
      return (
        <div className="sf-wrap">
          <Heading title={s.title} text={s.subtitle} more={{ href: col ? `${base}/collections/${col.handle}` : `${base}/products`, label: words.viewAll }} />
          <ProductList products={list} base={base} variant={s.variant} card={s.card || spec.layout.card} words={words} cols={s.columns} />
        </div>
      );
    }
    case "featured": {
      const p = featured(s, ctx);
      if (!p) return null;
      const src = s.image || p.thumbnail;
      return (
        <div className="sf-wrap featured">
          <div className="fp-media art art-gradient" data-p="media">{src && <Img src={src} alt={p.title} />}</div>
          <div className="fp-info" {...(s.variant === "halves" && { "data-tone": "primary" })}>
            {s.title && <span className="eyebrow">{s.title}</span>}
            <h2 data-p="title"><Link href={`${base}/p/${p.handle}`}>{p.title}</Link></h2>
            <div className="fp-price" data-p="price">{p.variants.length > 1 ? "From " : ""}{money(p.price, p.currency)}</div>
            <p data-p="text">{p.description}</p>
            <AddToCart key={p.id} slug={slug} variants={p.variants} label={words.addToCart} soldOut={words.soldOut} />
          </div>
        </div>
      );
    }
    case "collections":
      return (
        <div className="sf-wrap">
          <Heading title={s.title} text={s.subtitle} />
          <Items variant={s.variant}>
            {ctx.collections.map((c, i) => {
              const first = ctx.products.find((p) => p.collection?.id === c.id);
              return (
                <Link key={c.id} href={`${base}/collections/${c.handle}`} className={`it-item col-card art art-${["gradient", "pattern", "solid"][i % 3]}`}>
                  {first?.thumbnail && <Img src={first.thumbnail} />}
                  <span data-tone="media">{c.title}</span>
                </Link>
              );
            })}
          </Items>
        </div>
      );
    case "features":
      return (
        <div className="sf-wrap">
          <Heading title={s.title} text={s.subtitle} />
          <Items variant={s.variant}>{s.items.map((i: any, k: number) => <div className="it-item feature" key={k}><Icon name={i.icon} /><h3>{i.title}</h3><p>{i.text}</p></div>)}</Items>
        </div>
      );
    case "testimonials":
      return (
        <div className="sf-wrap">
          <Heading title={s.title} text={s.subtitle} />
          <Items variant={s.variant}>{s.items.map((q: any, k: number) => <figure className="it-item quote" key={k}><div className="stars" aria-label="5 out of 5 stars">★★★★★</div><blockquote>“{q.quote}”</blockquote><figcaption><b>{q.name}</b><span>{q.role}</span></figcaption></figure>)}</Items>
        </div>
      );
    case "stats":
      return (
        <div className="sf-wrap">
          <Heading title={s.title} />
          <Items variant={s.variant}>{s.items.map((i: any, k: number) => <div className="it-item stat" key={k}><b>{i.value}</b><span>{i.label}</span></div>)}</Items>
        </div>
      );
    case "gallery":
      return (
        <div className="sf-wrap">
          <Heading title={s.title} text={s.subtitle} />
          <Items variant={s.variant}>{s.items.map((i: any, k: number) => <figure className="it-item shot art art-gradient" key={k}>{i.image && <Img src={i.image} alt={i.caption} />}{i.caption && <figcaption data-tone="media">{i.caption}</figcaption>}</figure>)}</Items>
        </div>
      );
    case "logos":
      return (
        <div className="sf-wrap">
          <Heading title={s.title} />
          <Items variant={s.variant}>{s.items.map((i: any, k: number) => <div className="it-item logo-item" key={k}>{i.image ? <Img src={i.image} alt={i.name} /> : <b>{i.name}</b>}</div>)}</Items>
        </div>
      );
    case "imagetext":
      return (
        <div className="sf-wrap imagetext">
          <div className={`it-media art art-${s.style}`} data-p="media">{s.image && <Img src={s.image} />}</div>
          <div className="copy" {...(s.variant === "panel" && { "data-tone": "primary" })}>
            <h2 data-p="title">{s.title}</h2>
            <p data-p="text">{s.body}</p>
            <Cta label={s.ctaLabel} href={s.ctaHref} ctx={ctx} ghost />
          </div>
        </div>
      );
    case "banner":
      return (
        <div className="sf-wrap banner">
          {s.variant === "image" && <div className="banner-media art art-gradient">{s.image && <Img src={s.image} />}</div>}
          <div className="banner-in" {...(s.variant === "image" && { "data-tone": "media" })}>
            <p data-p="title">{s.text}{s.variant === "marquee" && <span aria-hidden="true">{s.text}</span>}</p>
            <Cta label={s.ctaLabel} href={s.ctaHref} ctx={ctx} />
          </div>
        </div>
      );
    case "faq":
      return (
        <div className="sf-wrap faq">
          <Heading title={s.title} />
          <div className="faq-list">{s.items.map((i: any, k: number) => <details key={k} open={["open", "tiles", "timeline"].includes(s.variant)}><summary>{i.q}</summary><p>{i.a}</p></details>)}</div>
        </div>
      );
    case "text":
      return (
        <div className="sf-wrap textsec">
          <Heading title={s.title} />
          <div className="prose">{String(s.body).split(/\n{2,}/).map((p, i) => <p key={i}>{p}</p>)}</div>
        </div>
      );
    case "newsletter":
      return (
        <div className="sf-wrap news">
          {s.variant === "image" && <div className="news-media art art-pattern">{s.image && <Img src={s.image} />}</div>}
          <div className="news-box" {...(s.variant === "image" ? { "data-tone": "media" } : ["box", "card", "bleed", "side"].includes(s.variant) && { "data-tone": "primary" })}>
            <div><h2 data-p="title">{s.title}</h2>{s.text && <p data-p="text">{s.text}</p>}</div>
            <NewsletterForm slug={slug} label={s.buttonLabel} />
          </div>
        </div>
      );
    case "contact":
      return (
        <div className="sf-wrap contact">
          <div className="contact-info">
            <Heading title={s.title} text={s.text} />
            <dl>
              {s.email && <div><dt>Email</dt><dd><a href={`mailto:${s.email}`}>{s.email}</a></dd></div>}
              {s.phone && <div><dt>Phone</dt><dd>{s.phone}</dd></div>}
              {s.address && <div><dt>Visit</dt><dd>{s.address}</dd></div>}
              {s.hours && <div><dt>Hours</dt><dd>{s.hours}</dd></div>}
            </dl>
          </div>
          <div className="contact-form" {...(s.variant === "panel" && { "data-tone": "primary" })}><ContactForm slug={slug} /></div>
        </div>
      );
    case "slideshow":
      return (
        <div className="sf-wrap slides">
          <Slides count={s.items.length}>
            {s.items.map((i: any, k: number) => (
              <div className="slide" key={k}>
                <div className={`slide-media art art-${["gradient", "pattern", "solid"][k % 3]}`} data-p="media">{i.image && <Img src={i.image} />}</div>
                <div className="slide-copy">
                  <h2 data-p="title">{i.headline}</h2>
                  {i.text && <p data-p="text">{i.text}</p>}
                  <Cta label={i.ctaLabel} href={i.ctaHref} ctx={ctx} />
                </div>
              </div>
            ))}
          </Slides>
        </div>
      );
    case "video":
    case "map":
      return (
        <div className="sf-wrap media-sec">
          <Heading title={s.title} text={s.text} />
          <div className="media-frame" data-p="media">
            {s.type === "video" ? <VideoBox src={s.video} title={s.title} />
              : <MapBox s={s} />}
          </div>
        </div>
      );
    case "countdown":
      return (
        <div className="sf-wrap countdown">
          <Heading title={s.title} text={s.text} />
          <Countdown end={s.end} />
          <Cta label={s.ctaLabel} href={s.ctaHref} ctx={ctx} />
        </div>
      );
    case "steps":
      return (
        <div className="sf-wrap">
          <Heading title={s.title} text={s.subtitle} />
          <Items variant={s.variant}>{s.items.map((i: any, k: number) => <div className="it-item feature step" key={k}><div className="step-top"><b>{k + 1}</b><Icon name={i.icon} /></div><h3>{i.title}</h3><p>{i.text}</p></div>)}</Items>
        </div>
      );
    case "timeline":
      return (
        <div className="sf-wrap timeline">
          <Heading title={s.title} text={s.subtitle} />
          <ol className="tl">{s.items.map((i: any, k: number) => <li key={k}><time>{i.date}</time><div><h3>{i.title}</h3>{i.text && <p>{i.text}</p>}</div></li>)}</ol>
        </div>
      );
    case "team":
      return (
        <div className="sf-wrap">
          <Heading title={s.title} text={s.subtitle} />
          <Items variant={s.variant}>{s.items.map((i: any, k: number) => <div className="it-item person" key={k}><div className="person-pic art art-solid">{i.image ? <Img src={i.image} alt={i.name} /> : <span aria-hidden="true">{String(i.name).slice(0, 1)}</span>}</div><h3>{i.name}</h3><span className="muted">{i.role}</span>{i.text && <p>{i.text}</p>}</div>)}</Items>
        </div>
      );
    case "pricing":
      return (
        <div className="sf-wrap">
          <Heading title={s.title} text={s.subtitle} />
          <div className="plans">
            {s.items.map((i: any, k: number) => (
              <div className="plan" key={k} data-best={i.best || undefined} {...(i.best && s.variant === "color" && { "data-tone": "primary" })}>
                <h3>{i.name}</h3>
                <div className="plan-price"><b>{i.price}</b>{i.note && <span className="muted"> {i.note}</span>}</div>
                <ul>{lines(i.list).map((l, n) => <li key={n}>{l}</li>)}</ul>
                <Cta label={i.ctaLabel} href={i.ctaHref} ctx={ctx} ghost={!i.best} />
              </div>
            ))}
          </div>
        </div>
      );
    case "table":
      return <div className="sf-wrap tablesec"><Heading title={s.title} text={s.text} /><RowsTable s={s} /></div>;
    case "tabs":
      return <div className="sf-wrap tabsec"><Heading title={s.title} text={s.subtitle} /><TabBox items={s.items} /></div>;
    case "beforeafter":
      return (
        <div className="sf-wrap media-sec">
          <Heading title={s.title} text={s.text} />
          <div className="media-frame" data-p="media"><Compare before={s.before} after={s.after} labels={[s.beforeLabel, s.afterLabel]} /></div>
        </div>
      );
    case "ticker": {
      const words = s.items.filter((i: any) => i.text); // phrases
      // enough copies to fill a wide screen, twice, so the loop has no gap
      const run = Array.from({ length: Math.ceil(12 / Math.max(1, words.length)) }, () => words).flat();
      const row = (back: boolean) => <div className={`tick${back ? " tick-back" : ""}`} aria-hidden="true">{[...run, ...run].map((i: any, k: number) => <span key={k}>{i.text}</span>)}</div>;
      return <div className="ticker"><span className="sr">{words.map((i: any) => i.text).join(", ")}</span>{row(false)}{s.variant === "double" && row(true)}</div>;
    }
    case "quote":
      return (
        <div className="sf-wrap">
          <figure className="bigquote" {...(s.variant === "color" && { "data-tone": "primary" })}>
            {s.variant === "picture" && <div className="art art-gradient" data-p="media">{s.image && <Img src={s.image} />}</div>}
            <div><blockquote data-p="title">{s.text}</blockquote>{(s.name || s.role) && <figcaption data-p="text"><b>{s.name}</b> <span className="muted">{s.role}</span></figcaption>}</div>
          </figure>
        </div>
      );
    case "lookbook": {
      const list = looks(s, ctx);
      return (
        <div className="sf-wrap look">
          <div className="look-media art art-gradient" data-p="media">{s.image && <Img src={s.image} />}</div>
          <div className="look-side" {...(s.variant === "panel" && { "data-tone": "primary" })}>
            <Heading title={s.title} text={s.text} />
            <div className="look-list">{list.map((p) => <Link key={p.id} href={`${base}/p/${p.handle}`}>{p.thumbnail && <Img src={p.thumbnail} />}<span><b>{p.title}</b><span className="muted">{p.variants.length > 1 ? "From " : ""}{money(p.price, p.currency)}</span></span></Link>)}</div>
          </div>
        </div>
      );
    }
    case "promos":
      return (
        <div className="sf-wrap">
          <Heading title={s.title} text={s.subtitle} />
          <Items variant={s.variant}>
            {s.items.map((i: any, k: number) => (
              <Link key={k} href={resolveHref(base, i.ctaHref || "/products", ctx.collections, spec.pages) ?? base} className={`it-item col-card promo art art-${["gradient", "pattern", "solid"][k % 3]}`}>
                {i.image && <Img src={i.image} />}
                <div className="promo-copy" data-tone="media"><h3>{i.title}</h3>{i.text && <p>{i.text}</p>}{i.ctaLabel && <b>{i.ctaLabel} →</b>}</div>
              </Link>
            ))}
          </Items>
        </div>
      );
    case "locations":
      return (
        <div className="sf-wrap">
          <Heading title={s.title} text={s.subtitle} />
          <Items variant={s.variant}>
            {s.items.map((i: any, k: number) => (
              <address className="it-item place" key={k}>
                <h3>{i.name}</h3>{i.address && <p>{i.address}</p>}{i.hours && <p className="muted">{i.hours}</p>}{i.phone && <p><a href={`tel:${i.phone.replace(/[^+\d]/g, "")}`}>{i.phone}</a></p>}
                {i.address && <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(i.address)}`} target="_blank" rel="noreferrer">{words.directions}</a>}
              </address>
            ))}
          </Items>
        </div>
      );
    case "divider":
      return <div className="sf-wrap divider" data-size={s.size} role="separator" />;
    default:
      return null;
  }
}

export function Sections({ list, ctx }: { list: Section[]; ctx: Ctx }) {
  const today = new Date().toISOString().slice(0, 10);
  // the preview shows planned sections too, so they can be prepared
  const now = (s: Section) => ctx.slug.includes("~") || ((!s.from || s.from <= today) && (!s.until || s.until >= today));
  return <>{list.filter((s) => !s.hidden && now(s)).map((s) => <RenderSection key={s.id} s={s} ctx={ctx} />)}</>;
}
