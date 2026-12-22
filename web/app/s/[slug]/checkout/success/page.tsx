import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Order confirmed" };

export default async function Success({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ n?: string; e?: string }> }) {
  const { slug } = await params;
  const { n, e } = await searchParams;
  return (
    <div className="sf-wrap done">
      <div className="tick">✓</div>
      <h1>Thank you for your order</h1>
      <p>Your order number is <b>#{n}</b>.{e ? <> We will send updates to {e}.</> : null}</p>
      <Link href={`/s/${slug}/products`} className="sf-btn">Continue shopping</Link>
    </div>
  );
}
