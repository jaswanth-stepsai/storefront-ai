import type { Metadata } from "next";
import { loadCollections, loadStore, productsFor } from "@/lib/ctx";
import { RenderSection } from "@/components/sf/sections";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Collections" };

export default async function Collections({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { spec } = await loadStore(slug);
  // the same layout the home page uses for collections, so the two look like one site
  const own = spec.sections.find((s) => s.type === "collections");
  const section = { id: own?.id ?? "collections", type: "collections" as const, variant: own?.variant ?? "grid", tone: "page" as const, title: "", subtitle: "" };
  const [products, collections] = await Promise.all([productsFor(slug, [section]), loadCollections(slug)]);
  return (
    <>
      <div className="sf-wrap page-head"><h1>{spec.labels.collectionsTitle}</h1></div>
      <RenderSection s={section} ctx={{ slug, base: `/s/${slug}`, products, collections, spec }} />
    </>
  );
}
