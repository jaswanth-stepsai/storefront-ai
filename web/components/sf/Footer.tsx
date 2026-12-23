import Link from "next/link";
import type { Spec } from "@/lib/spec";
import type { Collection, Region } from "@/lib/medusa";
import RegionPicker from "./RegionPicker";
import { resolveHref } from "./links";
import { NewsletterForm } from "./Forms";
import { Logo } from "./Header";

export default function Footer({ slug, spec, collections, regions, region }: { slug: string; spec: Spec; collections: Collection[]; regions: Region[]; region: string | null }) {
  const base = `/s/${slug}`;
  const variant = spec.layout.footer;
  const tone = spec.options.footerTone ?? (variant === "inverse" ? "inverse" : "surface");
  // With no columns written, the footer lists the shop and whatever pages exist.
  const columns = spec.footer.columns.length ? spec.footer.columns : [
    { title: "Shop", links: [{ label: "All products", href: "/products" }, { label: "Collections", href: "/collections" }, { label: "Search", href: "/search" }] },
    ...(spec.pages.length ? [{ title: "Information", links: spec.pages.map((p) => ({ label: p.title, href: `/pages/${p.slug}` })) }] : []),
  ];
  return (
    <footer className="ft" data-c="footer" data-v={variant} data-tone={tone}>
      <div className="sf-wrap ft-in">
        <div className="ft-brand">
          <div className="ft-logo" data-p="logo"><Logo name={spec.name} brand={spec.brand} /></div>
          {spec.tagline && <p>{spec.tagline}</p>}
          <div className="ft-social" data-p="links">{Object.entries(spec.site.social).map(([n, href]) => href && <a key={n} href={href} target="_blank" rel="noreferrer">{n === "x" ? "X" : n}</a>)}</div>
        </div>
        <div className="ft-news"><NewsletterForm slug={slug} label="Join" /></div>
        <nav className="ft-cols">
          {columns.map((c, i) => (
            <div key={i}>
              <h4 data-p="title">{c.title}</h4>
              {c.links.map((l, j) => { const to = resolveHref(base, l.href, collections, spec.pages); return to && <Link key={j} href={to} data-p="links">{l.label}</Link>; })}
            </div>
          ))}
        </nav>
        <div className="ft-base"><span>{spec.footer.text || `© ${new Date().getFullYear()} ${spec.name}. All rights reserved.`}</span>{regions.length > 1 && <RegionPicker slug={slug} regions={regions} value={region} />}<span>{spec.labels.footerNote}</span></div>
      </div>
    </footer>
  );
}
