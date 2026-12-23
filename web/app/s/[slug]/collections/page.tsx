import type { Metadata } from "next";
import { loadCollections, loadProducts, loadStore } from "@/lib/ctx";
import { RenderSection } from "@/components/sf/sections";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Collections" };

export default async function Collections({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [store, products, collections] = await Promise.all([loadStore(slug), loadProducts(slug), loadCollections(slug)]);
  const { spec } = store;
  // the same layout the home page uses for collections, so the two look like one site
  const own = spec.sections.find((s) => s.type === "collections");
  return (
    <>
      <div className="sf-wrap page-head"><h1>{spec.labels.collectionsTitle}</h1></div>
      <RenderSection s={{ id: own?.id ?? "collections", type: "collections", variant: own?.variant ?? "grid", tone: "page", title: "", subtitle: "" }} ctx={{ slug, base: `/s/${slug}`, products, collections, spec }} />
    </>
  );
}
