import { cache } from "react";
import { cookies } from "next/headers";
import { allCollections, loadStoreOrNull as find, order, queryProducts, regionCookie, StoreError, type Collection, type Product } from "./medusa";
import type { Section } from "./spec";

// Server-side helpers for storefront pages. Each is read once per request, however many parts of the page ask.
export const loadStoreOrNull = cache(async (slug: string) => find(slug, (await cookies()).get(regionCookie(slug))?.value));
export const loadStore = async (slug: string) => {
  const s = await loadStoreOrNull(slug);
  if (!s) throw new StoreError("Storefront not found");
  return s;
};
export const loadCollections = cache(async (slug: string): Promise<Collection[]> => allCollections(await loadStore(slug)).catch(() => []));
export const loadProducts = cache(async (slug: string): Promise<Product[]> => (await queryProducts(await loadStore(slug), { per: 100 })).products);

// The newest products, plus whatever these sections name or sort by that is not among them.
export async function productsFor(slug: string, sections: Section[]): Promise<Product[]> {
  const [store, collections, newest] = await Promise.all([loadStore(slug), loadCollections(slug), loadProducts(slug)]);
  const names = new Set<string>();
  const more = sections.filter((s) => !s.hidden).flatMap((s) => {
    if (s.type === "featured" && s.product) names.add(s.product);
    if (s.type === "lookbook") for (const i of s.items) if (i.product) names.add(i.product);
    const col = s.type === "products" && s.collection ? collections.find((c) => c.title.toLowerCase() === s.collection.toLowerCase()) : undefined;
    return s.type === "products" && (col || s.sort !== "new") ? [queryProducts(store, { collection: col?.id, sort: s.sort, per: 50 })] : [];
  });
  // each collection's tile shows one of its products
  if (sections.some((s) => s.type === "collections" && !s.hidden)) for (const c of collections) if (!newest.some((p) => p.collection?.id === c.id)) more.push(queryProducts(store, { collection: c.id, per: 1 }));
  const known = new Set(newest.map((p) => p.title.toLowerCase()));
  if (newest.length === 100) for (const q of names) if (!known.has(q.toLowerCase())) more.push(queryProducts(store, { q, per: 10 }));
  const extra = await Promise.all(more.map((m) => m.then((r) => r.products, () => [])));
  return [...new Map([...newest, ...extra.flat()].map((p) => [p.id, p])).values()].sort(order("new"));
}
