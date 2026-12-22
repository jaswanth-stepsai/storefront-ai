import type { Metadata } from "next";
import Link from "next/link";
import "./storefront.css";
import { loadStoreOrNull } from "@/lib/medusa";
import { onColor } from "@/lib/color";
import { loadCollections } from "@/lib/ctx";
import Header from "@/components/sf/Header";
import { resolveHref } from "@/components/sf/links";
import { NewsletterForm } from "@/components/sf/Forms";

const FONTS = {
  sans: "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
  serif: "'Iowan Old Style', 'Palatino Linotype', Palatino, Georgia, 'Times New Roman', serif",
  mono: "ui-monospace, 'SF Mono', Menlo, Consolas, monospace",
  display: "'Avenir Next', 'Trebuchet MS', 'Segoe UI', Verdana, sans-serif",
};

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const s = await loadStoreOrNull((await params).slug);
  return { title: { default: s?.spec.name ?? "Store", template: `%s | ${s?.spec.name ?? "Store"}` }, description: s?.spec.tagline };
}

export default async function StoreLayout({ children, params }: { children: React.ReactNode; params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const store = await loadStoreOrNull(slug);
  if (!store) return <div style={{ minHeight: "100vh", display: "grid", placeItems: "center", fontFamily: "system-ui", textAlign: "center", padding: 24 }}><div><h1>Storefront not found</h1><p style={{ color: "#666" }}>This storefront does not exist or is paused.</p></div></div>;
  const { spec } = store;
  const t = spec.theme;
  const base = `/s/${slug}`;
  const collections = await loadCollections(slug);
  const nav = spec.nav.map((n) => ({ label: n.label, href: resolveHref(base, n.href, collections) }));
  const vars = {
    "--primary": t.primary, "--on-primary": onColor(t.primary), "--accent": t.accent, "--on-accent": onColor(t.accent),
    "--bg": t.background, "--text": t.text, "--font": t.template === "boutique" && t.font === "sans" ? FONTS.serif : FONTS[t.font],
  } as React.CSSProperties;
  return (
    <div className="sf" data-template={t.template} data-radius={t.radius} style={vars}>
      {spec.announcement && <div className="sf-announce">{spec.announcement}</div>}
      <Header slug={slug} name={spec.name} nav={nav} />
      <main>{children}</main>
      <footer className="sf-footer">
        <div className="sf-wrap foot-grid">
          <div className="foot-brand">
            <div className="sf-logo">{spec.name}</div>
            {spec.tagline && <p>{spec.tagline}</p>}
            <NewsletterForm slug={slug} label="Join" />
          </div>
          {spec.footer.columns.map((c, i) => (
            <div key={i}><h4>{c.title}</h4>{c.links.map((l, j) => <Link key={j} href={resolveHref(base, l.href, collections)}>{l.label}</Link>)}</div>
          ))}
        </div>
        <div className="sf-wrap foot-base"><span>{spec.footer.text || `© ${new Date().getFullYear()} ${spec.name}. All rights reserved.`}</span><span>Secure checkout</span></div>
      </footer>
    </div>
  );
}
