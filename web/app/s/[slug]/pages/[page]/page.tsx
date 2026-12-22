import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { loadCollections, loadProducts, loadStore } from "@/lib/ctx";
import { RenderSection } from "@/components/sf/sections";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string; page: string }> }): Promise<Metadata> {
  const { slug, page } = await params;
  return { title: (await loadStore(slug)).spec.pages.find((p) => p.slug === page)?.title };
}

export default async function ContentPage({ params }: { params: Promise<{ slug: string; page: string }> }) {
  const { slug, page } = await params;
  const store = await loadStore(slug);
  const p = store.spec.pages.find((x) => x.slug === page);
  if (!p) notFound();
  const [products, collections] = await Promise.all([loadProducts(slug), loadCollections(slug)]);
  const ctx = { slug, base: `/s/${slug}`, products, collections };
  return <>{p.sections.map((s, i) => <RenderSection key={i} s={s} ctx={ctx} />)}</>;
}
