import Link from "next/link";
import type { Section, Spec } from "@/lib/spec";
import type { Collection, Product } from "@/lib/medusa";
import { Icon } from "./icons";
import { resolveHref } from "./links";
import { ContactForm, NewsletterForm } from "./Forms";
import { ProductList } from "./ProductList";
import AddToCart from "./AddToCart";
import { money } from "./format";
import { Countdown, Slides, VideoBox } from "./Widgets";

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

export function RenderSection({ s, ctx }: { s: Section; ctx: Ctx }) {
  const onMedia = s.type === "hero" && ["overlay", "bleed", "corner"].includes(s.variant);
  return (
    <section id={`s-${s.id}`} className={`sx sx-${s.type}`} data-v={s.variant} data-tone={s.tone} data-pic={ctx.spec.styles[`section:${s.id}`]?.base?.["background-image"] ? "" : undefined} data-show={s.show} data-anim={s.anim}>
      <Body s={s} ctx={ctx} onMedia={onMedia} />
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
          <div className="hero-copy" {...(onMedia && { "data-tone": "media" })}>
            {s.eyebrow && <span className="eyebrow" data-p="eyebrow">{s.eyebrow}</span>}
            <h1 data-p="title">{s.headline}</h1>
            {s.subheadline && <p className="lead" data-p="text">{s.subheadline}</p>}
            <Cta label={s.ctaLabel} href={s.ctaHref} ctx={ctx} />
          </div>
        </div>
      );
    case "products": {
      const col = s.collection ? ctx.collections.find((c) => c.title.toLowerCase() === s.collection.toLowerCase()) : null;
      const list = col ? ctx.products.filter((p) => p.collection?.id === col.id) : ctx.products;
      return (
        <div className="sf-wrap">
          <Heading title={s.title} text={s.subtitle} more={{ href: col ? `${base}/collections/${col.handle}` : `${base}/products`, label: words.viewAll }} />
          <ProductList products={list.slice(0, s.limit)} base={base} variant={s.variant} card={s.card || spec.layout.card} words={words} cols={s.columns} />
        </div>
      );
    }
    case "featured": {
      const p = ctx.products.find((x) => x.title.toLowerCase() === String(s.product).toLowerCase()) ?? ctx.products[0];
      if (!p) return null;
      const src = s.image || p.thumbnail;
      return (
        <div className="sf-wrap featured">
          <div className="fp-media art art-gradient" data-p="media">{src && <Img src={src} alt={p.title} />}</div>
          <div className="fp-info" {...(s.variant === "halves" && { "data-tone": "primary" })}>
            {s.title && <span className="eyebrow">{s.title}</span>}
            <h2 data-p="title"><Link href={`${base}/p/${p.handle}`}>{p.title}</Link></h2>
            <div className="fp-price" data-p="price">{p.variants.length > 1 ? "From " : ""}{money(p.price)}</div>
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
          <div className="copy">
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
              : s.address ? <iframe title={s.title || "Map"} loading="lazy" src={`https://www.google.com/maps?q=${encodeURIComponent(s.address)}&output=embed`} />
              : <div className="media-empty">Add an address to show the map</div>}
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
    case "divider":
      return <div className="sf-wrap divider" data-size={s.size} role="separator" />;
    default:
      return null;
  }
}

export function Sections({ list, ctx }: { list: Section[]; ctx: Ctx }) {
  return <>{list.filter((s) => !s.hidden).map((s) => <RenderSection key={s.id} s={s} ctx={ctx} />)}</>;
}
