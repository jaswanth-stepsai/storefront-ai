import type { Metadata } from "next";
import { loadCollections, loadProducts } from "@/lib/ctx";
import { RenderSection } from "@/components/sf/sections";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Collections" };

export default async function Collections({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [products, collections] = await Promise.all([loadProducts(slug), loadCollections(slug)]);
  return (
    <div className="sf-wrap">
      <div className="page-head"><h1>Collections</h1></div>
      <RenderSection s={{ type: "collections", title: "", subtitle: "" }} ctx={{ slug, base: `/s/${slug}`, products, collections }} />
    </div>
  );
}
