import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { loadCollections, loadProducts, loadStore } from "@/lib/ctx";
import { ProductList } from "@/components/sf/ProductList";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string; handle: string }> }): Promise<Metadata> {
  const { slug, handle } = await params;
  return { title: (await loadCollections(slug)).find((c) => c.handle === handle)?.title };
}

export default async function CollectionPage({ params }: { params: Promise<{ slug: string; handle: string }> }) {
  const { slug, handle } = await params;
  const [store, collections, products] = await Promise.all([loadStore(slug), loadCollections(slug), loadProducts(slug)]);
  const c = collections.find((x) => x.handle === handle);
  if (!c) notFound();
  const { layout, labels } = store.spec;
  const list = products.filter((p) => p.collection?.id === c.id);
  const base = `/s/${slug}`;
  return (
    <div className="sf-wrap">
      <div className="crumbs"><Link href={`${base}/collections`}>{labels.collectionsTitle}</Link> / {c.title}</div>
      <div className="page-head"><h1>{c.title}</h1><p className="muted">{list.length} {list.length === 1 ? "product" : "products"}</p></div>
      <div className="page-body"><ProductList products={list} base={base} variant={layout.productList} card={layout.card} words={labels} /></div>
    </div>
  );
}
