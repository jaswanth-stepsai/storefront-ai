"use client";
import Link from "next/link";
import { Button } from "@medusajs/ui";
import { Plus } from "@medusajs/icons";
import { useApi, type StorefrontRow } from "@/lib/api";
import { Empty, Loading, PageHeader, Problem, StorefrontCard } from "@/components/console/ui";

export default function Storefronts() {
  const { data, loading, error } = useApi<{ storefronts: StorefrontRow[] }>("/platform/storefronts");
  const list = data?.storefronts ?? [];
  return (
    <>
      <PageHeader title="Storefronts" subtitle="Sites your customers shop on. Each one connects to a store you choose."
        actions={<Link href="/storefronts/new"><Button><Plus />Create a storefront</Button></Link>} />
      <Problem text={error} />
      {loading ? <Loading /> : !list.length ? (
        <Empty title="No storefronts yet" text="Describe your business and AI designs a storefront for you." action={<Link href="/storefronts/new"><Button>Create a storefront</Button></Link>} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{list.map((f) => <StorefrontCard key={f.id} f={f} />)}</div>
      )}
    </>
  );
}
