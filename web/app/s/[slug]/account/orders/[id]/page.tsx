import type { Metadata } from "next";
import { OrderDetail } from "@/components/sf/Account";

export const metadata: Metadata = { title: "Order" };

export default async function OrderPage({ params }: { params: Promise<{ slug: string; id: string }> }) {
  const { slug, id } = await params;
  return <OrderDetail slug={slug} id={id} />;
}
