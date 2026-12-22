import type { Metadata } from "next";
import CartPage from "@/components/sf/CartPage";

export const metadata: Metadata = { title: "Cart" };

export default async function Cart({ params }: { params: Promise<{ slug: string }> }) {
  return <div className="sf-wrap"><CartPage slug={(await params).slug} /></div>;
}
