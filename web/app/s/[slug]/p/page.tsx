import { notFound, redirect } from "next/navigation";
import { loadProducts } from "@/lib/ctx";

export const dynamic = "force-dynamic";

// Lets the editor show "a product page" without knowing any product.
export default async function FirstProduct({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [first] = await loadProducts(slug);
  if (!first) notFound();
  redirect(`/s/${slug}/p/${first.handle}`);
}
