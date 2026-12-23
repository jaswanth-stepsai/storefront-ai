import type { Metadata } from "next";
import "./styles/base.css";
import "./styles/buttons.css";
import "./styles/header.css";
import "./styles/cards.css";
import "./styles/lists.css";
import "./styles/sections.css";
import "./styles/pages.css";
import "./styles/extras.css";
import "./styles/blocks.css";
import "./styles/more.css";
import "./styles/options.css";
import Link from "next/link";
import Extras from "@/components/sf/Extras";
import { loadCollections, loadStoreOrNull } from "@/lib/ctx";
import { fontHref, styleSheet, tokens } from "@/lib/style";
import { MineProvider } from "@/components/sf/Mine";
import Header from "@/components/sf/Header";
import Footer from "@/components/sf/Footer";
import ContrastGuard from "@/components/sf/ContrastGuard";
import { resolveHref } from "@/components/sf/links";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const s = await loadStoreOrNull((await params).slug);
  if (!s) return { title: "Store" };
  const { name, tagline, brand, site } = s.spec;
  const title = site.seoTitle || name, description = site.seoDescription || tagline, icon = site.favicon || brand.logo;
  return {
    title: { default: title, template: `%s | ${name}` }, description, openGraph: { title, description, ...(site.shareImage && { images: [site.shareImage] }) },
    ...(s.slug.includes("~") && { robots: { index: false } }), ...(icon && { icons: { icon } }),
  };
}

export default async function StoreLayout({ children, params }: { children: React.ReactNode; params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const store = await loadStoreOrNull(slug);
  if (!store) return <div style={{ minHeight: "100vh", display: "grid", placeItems: "center", fontFamily: "system-ui", textAlign: "center", padding: 24 }}><div><h1>Storefront not found</h1><p style={{ color: "#666" }}>This storefront does not exist or is paused.</p></div></div>;
  const { spec } = store;
  const base = `/s/${slug}`;
  const collections = await loadCollections(slug);
  const links = spec.nav.length ? spec.nav : [{ label: "Shop", href: "/products" }, { label: "Collections", href: "/collections" }];
  const nav = links.flatMap((n) => { const href = resolveHref(base, n.href, collections, spec.pages); return href ? [{ label: n.label, href }] : []; });
  const made = (part: string) => { const id = spec.mine?.[part], layout = id ? spec.custom?.[id] : undefined; return id && layout ? { id, base: spec.layout[part], layout } : null; };
  const font = fontHref(spec.theme);
  const css = styleSheet(spec);
  const more = spec.site.announcementHref ? resolveHref(base, spec.site.announcementHref, collections, spec.pages) : null;
  const marquee = spec.layout.announcement === "marquee";
  return (
    <div className="sf" data-btn={spec.layout.button} data-head={spec.layout.heading} data-cart={spec.layout.cart}
      data-tex={spec.theme.texture} data-motion={spec.theme.motion} data-surface={spec.theme.surface ? "" : undefined} data-o={Object.entries(spec.options).map(([k, v]) => `${k}-${v}`).join(" ") || undefined}
      lang={spec.site.lang} dir={["ar", "he"].includes(spec.site.lang) ? "rtl" : undefined} style={tokens(spec.theme) as React.CSSProperties}>
      {font && <link rel="stylesheet" href={font} />}
      {css && <style dangerouslySetInnerHTML={{ __html: css }} />}
      {spec.announcement && <div className="an" data-v={spec.layout.announcement}><span>{more ? <Link href={more}>{spec.announcement}</Link> : spec.announcement}</span>{marquee && <span aria-hidden="true">{spec.announcement}</span>}</div>}
      <Header slug={slug} name={spec.name} brand={spec.brand} variant={spec.layout.header} tree={made("header")?.layout.tree} nav={nav} collections={collections} />
      <main><MineProvider value={made("card")}>{children}</MineProvider></main>
      <Footer slug={slug} spec={spec} collections={collections} regions={store.regions} region={store.region_id} tree={made("footer")?.layout.tree} />
      <Extras slug={slug} site={spec.site} preview={slug.includes("~")} />
      <ContrastGuard />
    </div>
  );
}
