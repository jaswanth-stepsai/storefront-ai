import type { Metadata } from "next";
import Link from "next/link";
import { loadCollections, loadStore } from "@/lib/ctx";
import { queryProducts, type Sort } from "@/lib/medusa";
import { ProductGrid } from "@/components/sf/sections";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Shop" };

export default async function Shop({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  const { slug } = await params;
  const sp = await searchParams;
  const store = await loadStore(slug);
  const collections = await loadCollections(slug);
  const num = (v?: string) => (v && Number.isFinite(Number(v)) && v !== "" ? Number(v) : undefined);
  const res = await queryProducts(store, { collection: sp.collection, sort: (sp.sort as Sort) || "new", min: num(sp.min), max: num(sp.max), page: num(sp.page), per: 12 });
  const base = `/s/${slug}`;
  const link = (over: Record<string, string | undefined>) => {
    const q = new URLSearchParams(Object.entries({ ...sp, ...over }).filter(([, v]) => v) as [string, string][]);
    return `${base}/products${q.size ? `?${q}` : ""}`;
  };
  return (
    <div className="sf-wrap">
      <div className="page-head"><h1>Shop</h1><p className="muted">{res.total} {res.total === 1 ? "product" : "products"}</p></div>
      <div className="shop">
        <aside className="filters">
          <h4>Collections</h4>
          <Link href={link({ collection: undefined, page: undefined })} className={!sp.collection ? "on" : ""}>All products</Link>
          {collections.map((c) => <Link key={c.id} href={link({ collection: c.id, page: undefined })} className={sp.collection === c.id ? "on" : ""}>{c.title}</Link>)}
          <h4>Price</h4>
          <form method="get" className="price-f">
            {sp.collection && <input type="hidden" name="collection" value={sp.collection} />}
            {sp.sort && <input type="hidden" name="sort" value={sp.sort} />}
            <input name="min" type="number" min="0" placeholder="Min" defaultValue={sp.min} aria-label="Minimum price" />
            <input name="max" type="number" min="0" placeholder="Max" defaultValue={sp.max} aria-label="Maximum price" />
            <button className="sf-btn ghost">Apply</button>
          </form>
        </aside>
        <div>
          <div className="toolbar">
            <span className="muted">Sort by</span>
            {([["new", "Newest"], ["price-asc", "Price: low to high"], ["price-desc", "Price: high to low"], ["name", "Name"]] as const).map(([v, l]) => (
              <Link key={v} href={link({ sort: v, page: undefined })} className={(sp.sort || "new") === v ? "on" : ""}>{l}</Link>
            ))}
          </div>
          <ProductGrid products={res.products} base={base} cols={3} />
          {res.pages > 1 && (
            <nav className="pager">
              {Array.from({ length: res.pages }, (_, i) => i + 1).map((n) => <Link key={n} href={link({ page: String(n) })} className={n === res.page ? "on" : ""}>{n}</Link>)}
            </nav>
          )}
        </div>
      </div>
    </div>
  );
}
