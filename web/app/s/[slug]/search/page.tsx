import type { Metadata } from "next";
import { loadStore } from "@/lib/ctx";
import { queryProducts } from "@/lib/medusa";
import { ProductList } from "@/components/sf/ProductList";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Search" };

export default async function Search({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ q?: string }> }) {
  const { slug } = await params;
  const q = ((await searchParams).q || "").trim();
  const store = await loadStore(slug);
  const res = q ? await queryProducts(store, { q, per: 48 }) : null;
  const { layout, labels } = store.spec;
  return (
    <div className="sf-wrap">
      <div className="page-head"><h1>{labels.searchTitle}</h1></div>
      <form method="get" className="inline-form" style={{ maxWidth: 560, marginTop: 16 }}>
        <input name="q" defaultValue={q} placeholder="Search products" aria-label="Search products" autoFocus />
        <button className="sf-btn" data-c="button">Search</button>
      </form>
      <div className="page-body">
        {res && <p className="muted" style={{ marginBottom: 20 }}>{res.total} {res.total === 1 ? "result" : "results"} for “{q}”</p>}
        {res && <ProductList products={res.products} base={`/s/${slug}`} variant={layout.productList} card={layout.card} words={labels} cols={4} />}
      </div>
    </div>
  );
}
