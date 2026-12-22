import type { Metadata } from "next";
import { OrdersList } from "@/components/sf/Account";

export const metadata: Metadata = { title: "My account" };

export default async function Orders({ params }: { params: Promise<{ slug: string }> }) {
  return <OrdersList slug={(await params).slug} />;
}
