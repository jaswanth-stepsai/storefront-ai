import type { Metadata } from "next";
import { loadStore } from "@/lib/ctx";
import { queryProducts } from "@/lib/medusa";
import { ProductGrid } from "@/components/sf/sections";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Search" };

export default async function Search({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ q?: string }> }) {
  const { slug } = await params;
  const q = ((await searchParams).q || "").trim();
  const store = await loadStore(slug);
  const res = q ? await queryProducts(store, { q, per: 48 }) : null;
  return (
    <div className="sf-wrap">
      <div className="page-head"><h1>Search</h1></div>
      <form method="get" className="inline-form" style={{ maxWidth: 560, marginTop: 16 }}>
        <input name="q" defaultValue={q} placeholder="Search products" aria-label="Search products" autoFocus />
        <button className="sf-btn">Search</button>
      </form>
      <div className="sec" style={{ paddingTop: 32 }}>
        {res && <p className="muted" style={{ marginBottom: 20 }}>{res.total} {res.total === 1 ? "result" : "results"} for “{q}”</p>}
        {res && <ProductGrid products={res.products} base={`/s/${slug}`} cols={4} />}
      </div>
    </div>
  );
}
