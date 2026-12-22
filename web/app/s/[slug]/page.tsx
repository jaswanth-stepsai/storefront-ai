import { loadCollections, loadProducts, loadStore } from "@/lib/ctx";
import { RenderSection } from "@/components/sf/sections";

export const dynamic = "force-dynamic";

export default async function Home({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [store, products, collections] = await Promise.all([loadStore(slug), loadProducts(slug), loadCollections(slug)]);
  const ctx = { slug, base: `/s/${slug}`, products, collections };
  return <>{store.spec.sections.map((s, i) => <RenderSection key={i} s={s} ctx={ctx} />)}</>;
}
