import Link from "next/link";
import type { Section } from "@/lib/spec";
import type { Collection, Product } from "@/lib/medusa";
import { Icon } from "./icons";
import { money } from "./format";
import { resolveHref } from "./links";
import { ContactForm, NewsletterForm } from "./Forms";

export type Ctx = { slug: string; base: string; products: Product[]; collections: Collection[] };

export function ProductCard({ p, base }: { p: Product; base: string }) {
  return (
    <Link href={`${base}/p/${p.handle}`} className="card">
      <div className="thumb">
        {p.thumbnail && /* eslint-disable-next-line @next/next/no-img-element */ <img src={p.thumbnail} alt={p.title} loading="lazy" />}
        {p.images[1] && /* eslint-disable-next-line @next/next/no-img-element */ <img className="alt" src={p.images[1]} alt="" loading="lazy" />}
        {p.soldOut && <span className="badge">Sold out</span>}
      </div>
      <div className="meta">
        <span className="name">{p.title}</span>
        <span className="price">{p.variants.length > 1 ? "From " : ""}{money(p.price)}</span>
      </div>
      {p.collection && <div className="cat">{p.collection.title}</div>}
    </Link>
  );
}

export function ProductGrid({ products, base, cols = 3 }: { products: Product[]; base: string; cols?: number }) {
  if (!products.length) return <div className="empty">No products found.</div>;
  return <div className="grid-products" style={{ ["--cols" as string]: cols }}>{products.map((p) => <ProductCard key={p.id} p={p} base={base} />)}</div>;
}

const CTA = ({ label, href }: { label: string; href: string }) => (label ? <Link href={href} className="sf-btn">{label}</Link> : null);

export function RenderSection({ s, ctx }: { s: Section; ctx: Ctx }) {
  const { base, slug } = ctx;
  const shop = `${base}/products`;
  switch (s.type) {
    case "hero":
      if (s.layout === "split")
        return (
          <section className="hero hero-split"><div className="sf-wrap grid">
            <div><h1>{s.headline}</h1><p className="lead">{s.subheadline}</p><CTA label={s.ctaLabel} href={shop} /></div>
            <div className={`art art-${s.style}`} style={{ minHeight: 440 }} />
          </div></section>
        );
      if (s.layout === "overlay")
        return (
          <section className="hero hero-overlay"><div className="sf-wrap"><div className={`art art-${s.style === "solid" ? "gradient" : s.style}`}>
            <div style={{ maxWidth: 620 }}><h1>{s.headline}</h1><p className="lead">{s.subheadline}</p><CTA label={s.ctaLabel} href={shop} /></div>
          </div></div></section>
        );
      return <section className="hero hero-centered"><div className="sf-wrap"><h1>{s.headline}</h1><p className="lead">{s.subheadline}</p><CTA label={s.ctaLabel} href={shop} /></div></section>;
    case "products": {
      const col = s.collection ? ctx.collections.find((c) => c.title.toLowerCase() === s.collection.toLowerCase()) : null;
      const list = col ? ctx.products.filter((p) => p.collection?.id === col.id) : ctx.products;
      return (
        <section className="sec"><div className="sf-wrap">
          <div className="sec-head"><div><h2 className="sec-title">{s.title}</h2>{s.subtitle && <p className="sec-sub">{s.subtitle}</p>}</div>
            <Link href={col ? `${base}/collections/${col.handle}` : shop} className="more">View all</Link></div>
          <ProductGrid products={list.slice(0, s.limit)} base={base} cols={s.columns} />
        </div></section>
      );
    }
    case "collections":
      return (
        <section className="sec"><div className="sf-wrap">
          <h2 className="sec-title">{s.title}</h2>{s.subtitle && <p className="sec-sub">{s.subtitle}</p>}
          {!s.subtitle && <div style={{ height: 28 }} />}
          <div className="col-grid">
            {ctx.collections.map((c, i) => {
              const first = ctx.products.find((p) => p.collection?.id === c.id);
              return (
                <Link key={c.id} href={`${base}/collections/${c.handle}`} className={`col-card art art-${["gradient", "pattern", "solid"][i % 3]}`}>
                  {first?.thumbnail && /* eslint-disable-next-line @next/next/no-img-element */ <img src={first.thumbnail} alt="" loading="lazy" />}
                  <span>{c.title}</span>
                </Link>
              );
            })}
          </div>
        </div></section>
      );
    case "features":
      return (
        <section className="sec"><div className="sf-wrap">
          {s.title && <h2 className="sec-title" style={{ marginBottom: 32 }}>{s.title}</h2>}
          <div className="features">{s.items.map((i, k) => <div className="feature" key={k}><Icon name={i.icon} /><h3>{i.title}</h3><p>{i.text}</p></div>)}</div>
        </div></section>
      );
    case "imagetext":
      return (
        <section className={`sec imagetext ${s.side}`}><div className="sf-wrap grid">
          <div className={`art art-${s.style}`} style={{ minHeight: 400 }} />
          <div><h2>{s.title}</h2><p style={{ whiteSpace: "pre-line" }}>{s.body}</p>{s.ctaLabel && <Link href={shop} className="sf-btn ghost">{s.ctaLabel}</Link>}</div>
        </div></section>
      );
    case "testimonials":
      return (
        <section className="sec"><div className="sf-wrap">
          {s.title && <h2 className="sec-title" style={{ marginBottom: 32 }}>{s.title}</h2>}
          <div className="quotes">{s.items.map((q, k) => <div className="quote" key={k}><div className="stars" aria-label="5 out of 5 stars">★★★★★</div><p>“{q.quote}”</p><b>{q.name}</b><span>{q.role}</span></div>)}</div>
        </div></section>
      );
    case "stats":
      return <section className="sec stats-sec"><div className="sf-wrap stats">{s.items.map((i, k) => <div key={k}><b>{i.value}</b><span>{i.label}</span></div>)}</div></section>;
    case "banner":
      return <section className="banner"><div className="sf-wrap"><p>{s.text}</p><CTA label={s.ctaLabel} href={shop} /></div></section>;
    case "faq":
      return (
        <section className="sec faq"><div className="sf-wrap" style={{ maxWidth: 820 }}>
          <h2 className="sec-title" style={{ marginBottom: 24 }}>{s.title}</h2>
          {s.items.map((i, k) => <details key={k}><summary>{i.q}</summary><p>{i.a}</p></details>)}
        </div></section>
      );
    case "text":
      return <section className="sec"><div className="sf-wrap textsec"><h2 className="sec-title">{s.title}</h2>{s.body.split(/\n{2,}/).map((p, i) => <p key={i}>{p}</p>)}</div></section>;
    case "newsletter":
      return (
        <section className="sec news"><div className="sf-wrap"><div className="news-box">
          <h2>{s.title}</h2>{s.text && <p>{s.text}</p>}<NewsletterForm slug={slug} label={s.buttonLabel} />
        </div></div></section>
      );
    case "contact":
      return (
        <section className="sec"><div className="sf-wrap contact">
          <div>
            <h2 className="sec-title">{s.title}</h2>{s.text && <p className="sec-sub">{s.text}</p>}
            <dl className="info">
              {s.email && <><dt>Email</dt><dd><a href={`mailto:${s.email}`}>{s.email}</a></dd></>}
              {s.phone && <><dt>Phone</dt><dd>{s.phone}</dd></>}
              {s.address && <><dt>Visit</dt><dd>{s.address}</dd></>}
              {s.hours && <><dt>Hours</dt><dd>{s.hours}</dd></>}
            </dl>
          </div>
          <ContactForm slug={slug} />
        </div></section>
      );
  }
}

export { resolveHref };
