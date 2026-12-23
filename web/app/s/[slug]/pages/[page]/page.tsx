import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { loadCollections, loadStore, productsFor } from "@/lib/ctx";
import { Sections } from "@/components/sf/sections";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string; page: string }> }): Promise<Metadata> {
  const { slug, page } = await params;
  const p = (await loadStore(slug)).spec.pages.find((x) => x.slug === page);
  return { title: p?.title, description: p?.description || undefined };
}

export default async function ContentPage({ params }: { params: Promise<{ slug: string; page: string }> }) {
  const { slug, page } = await params;
  const store = await loadStore(slug);
  const p = store.spec.pages.find((x) => x.slug === page);
  if (!p) notFound();
  const [products, collections] = await Promise.all([productsFor(slug, p.sections), loadCollections(slug)]);
  if (!p.sections.some((s) => !s.hidden)) return <div className="sf-wrap page-head"><h1>{p.title}</h1></div>;
  return <Sections list={p.sections} ctx={{ slug, base: `/s/${slug}`, products, collections, spec: store.spec }} />;
}
