import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { loadProducts, loadStore } from "@/lib/ctx";
import { getProduct } from "@/lib/medusa";
import AddToCart from "@/components/sf/AddToCart";
import Gallery from "@/components/sf/Gallery";
import { ProductGrid } from "@/components/sf/sections";
import { money } from "@/components/sf/format";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string; handle: string }> }): Promise<Metadata> {
  const { slug, handle } = await params;
  const p = await getProduct(await loadStore(slug), handle).catch(() => null);
  return { title: p?.title, description: p?.description.slice(0, 160) };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string; handle: string }> }) {
  const { slug, handle } = await params;
  const store = await loadStore(slug);
  const p = await getProduct(store, handle).catch(() => null);
  if (!p) notFound();
  const base = `/s/${slug}`;
  const all = await loadProducts(slug);
  const related = [...all.filter((x) => x.id !== p.id && p.collection && x.collection?.id === p.collection.id), ...all.filter((x) => x.id !== p.id && x.collection?.id !== p.collection?.id)].slice(0, 4);
  return (
    <div className="sf-wrap">
      <div className="crumbs">
        <Link href={`${base}/products`}>Shop</Link>{p.collection && <> / <Link href={`${base}/collections/${p.collection.handle}`}>{p.collection.title}</Link></>} / {p.title}
      </div>
      <div className="pdp">
        <Gallery images={p.images} alt={p.title} />
        <div>
          {p.collection && <div className="eyebrow">{p.collection.title}</div>}
          <h1>{p.title}</h1>
          <div className="price">{p.variants.length > 1 ? "From " : ""}{money(p.price)}</div>
          <p className="desc">{p.description}</p>
          <AddToCart slug={slug} variants={p.variants} />
          <div className="acc">
            <details open><summary>Details</summary><p>{p.description || "No additional details."}</p></details>
            <details><summary>Shipping</summary><p>Orders ship within 2 business days. See our <Link href={`${base}/pages/shipping`}>shipping policy</Link>.</p></details>
            <details><summary>Returns</summary><p>Not right for you? Read our <Link href={`${base}/pages/returns`}>returns policy</Link>.</p></details>
          </div>
        </div>
      </div>
      {related.length > 0 && <div className="sec"><h2 className="sec-title" style={{ marginBottom: 28 }}>You may also like</h2><ProductGrid products={related} base={base} cols={4} /></div>}
    </div>
  );
}
