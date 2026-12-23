import { loadCollections, loadStore, productsFor } from "@/lib/ctx";
import { Sections } from "@/components/sf/sections";

export const dynamic = "force-dynamic";

export default async function Home({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const store = await loadStore(slug);
  const [products, collections] = await Promise.all([productsFor(slug, store.spec.sections), loadCollections(slug)]);
  return <Sections list={store.spec.sections} ctx={{ slug, base: `/s/${slug}`, products, collections, spec: store.spec }} />;
}
