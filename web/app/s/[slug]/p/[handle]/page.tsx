import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { loadProducts, loadStore } from "@/lib/ctx";
import { getProduct, queryProducts } from "@/lib/medusa";
import AddToCart from "@/components/sf/AddToCart";
import Gallery from "@/components/sf/Gallery";
import { Heading } from "@/components/sf/sections";
import { ProductList } from "@/components/sf/ProductList";
import { priceOf } from "@/components/sf/product";
import { Tree } from "@/components/sf/Tree";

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
  const [all, siblings] = await Promise.all([loadProducts(slug), p.collection ? queryProducts(store, { collection: p.collection.id, per: 5 }).then((r) => r.products) : []]);
  const related = [...siblings.filter((x) => x.id !== p.id), ...all.filter((x) => x.id !== p.id && x.collection?.id !== p.collection?.id)].slice(0, 4);
  const { layout, labels, pages } = store.spec;
  const has = (page: string) => pages.some((x) => x.slug === page);
  const crumbs = (
    <div className="crumbs">
      <Link href={`${base}/products`}>{labels.shopTitle}</Link>{p.collection && <> / <Link href={`${base}/collections/${p.collection.handle}`}>{p.collection.title}</Link></>} / {p.title}
    </div>
  );
  const gallery = <Gallery images={p.images} alt={p.title} />;
  const buy = <AddToCart slug={slug} variants={p.variants} label={labels.addToCart} soldOut={labels.soldOut} />;
  const details = (
    <div className="pdp-more" data-p="more">
      <details open><summary>{labels.details}</summary><p>{p.description || "No additional details."}</p></details>
      <details><summary>{labels.shipping}</summary><p>{labels.shippingText} {has("shipping") && <Link href={`${base}/pages/shipping`}>Read more</Link>}</p></details>
      <details><summary>{labels.returns}</summary><p>{labels.returnsText} {has("returns") && <Link href={`${base}/pages/returns`}>Read more</Link>}</p></details>
    </div>
  );
  const tree = store.spec.custom?.[store.spec.mine?.productPage ?? ""]?.tree;
  return (
    <div className="sf-wrap">
      {tree ? (
        <div className="pdp" data-c="productPage" data-v="mine"><Tree nodes={tree} part={{ bag: { title: p.title, price: priceOf(p), description: p.description, collection: p.collection?.title }, blocks: { gallery: () => gallery, buy: () => buy, crumbs: () => crumbs, details: () => details } }} /></div>
      ) : (
        <div className="pdp" data-c="productPage" data-v={layout.productPage}>
          {crumbs}
          <div className="pdp-head">
            {p.collection && <div className="eyebrow pdp-tag">{p.collection.title}</div>}
            <h1 data-p="title">{p.title}</h1>
            <div className="price" data-p="price">{priceOf(p)}</div>
          </div>
          <div className="pdp-media" data-p="media">{gallery}</div>
          <div className="pdp-buy">
            {p.description && <p className="desc" data-p="desc">{p.description}</p>}
            {buy}
          </div>
          {details}
        </div>
      )}
      {related.length > 0 && <div className="page-body related"><Heading title={labels.related} /><ProductList products={related} base={base} variant="grid" card={layout.card} words={labels} cols={4} /></div>}
    </div>
  );
}
