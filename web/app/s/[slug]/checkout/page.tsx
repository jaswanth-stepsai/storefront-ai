import type { Metadata } from "next";
import Checkout from "@/components/sf/Checkout";

export const metadata: Metadata = { title: "Checkout" };

export default async function CheckoutPage({ params }: { params: Promise<{ slug: string }> }) {
  return <div className="sf-wrap"><Checkout slug={(await params).slug} /></div>;
}
