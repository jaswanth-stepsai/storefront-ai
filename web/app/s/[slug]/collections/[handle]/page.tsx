import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { loadCollections, loadStore } from "@/lib/ctx";
import { queryProducts } from "@/lib/medusa";
import { Pager } from "@/components/sf/Pager";
import { ProductList } from "@/components/sf/ProductList";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string; handle: string }> }): Promise<Metadata> {
  const { slug, handle } = await params;
  return { title: (await loadCollections(slug)).find((c) => c.handle === handle)?.title };
}

export default async function CollectionPage({ params, searchParams }: { params: Promise<{ slug: string; handle: string }>; searchParams: Promise<{ page?: string }> }) {
  const { slug, handle } = await params;
  const [store, collections] = await Promise.all([loadStore(slug), loadCollections(slug)]);
  const c = collections.find((x) => x.handle === handle);
  if (!c) notFound();
  const { layout, labels } = store.spec;
  const res = await queryProducts(store, { collection: c.id, page: Number((await searchParams).page) || 1, per: 24 });
  const base = `/s/${slug}`;
  return (
    <div className="sf-wrap">
      <div className="crumbs"><Link href={`${base}/collections`}>{labels.collectionsTitle}</Link> / {c.title}</div>
      <div className="page-head"><h1>{c.title}</h1><p className="muted">{res.total} {res.total === 1 ? "product" : "products"}</p></div>
      <div className="page-body"><ProductList products={res.products} base={base} variant={layout.productList} card={layout.card} words={labels} /><Pager page={res.page} pages={res.pages} link={(n) => `?page=${n}`} /></div>
    </div>
  );
}
