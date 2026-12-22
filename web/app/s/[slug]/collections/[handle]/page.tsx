import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { loadCollections, loadProducts } from "@/lib/ctx";
import { ProductGrid } from "@/components/sf/sections";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string; handle: string }> }): Promise<Metadata> {
  const { slug, handle } = await params;
  return { title: (await loadCollections(slug)).find((c) => c.handle === handle)?.title };
}

export default async function CollectionPage({ params }: { params: Promise<{ slug: string; handle: string }> }) {
  const { slug, handle } = await params;
  const [collections, products] = await Promise.all([loadCollections(slug), loadProducts(slug)]);
  const c = collections.find((x) => x.handle === handle);
  if (!c) notFound();
  const list = products.filter((p) => p.collection?.id === c.id);
  const base = `/s/${slug}`;
  return (
    <div className="sf-wrap">
      <div className="crumbs"><Link href={`${base}/collections`}>Collections</Link> / {c.title}</div>
      <div className="page-head"><h1>{c.title}</h1><p className="muted">{list.length} {list.length === 1 ? "product" : "products"}</p></div>
      <div className="sec" style={{ paddingTop: 24 }}><ProductGrid products={list} base={base} cols={3} /></div>
    </div>
  );
}
