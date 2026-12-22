"use client";
import Link from "next/link";
import { Button } from "@medusajs/ui";
import { Plus } from "@medusajs/icons";
import { useApi, type StoreRow } from "@/lib/api";
import { Empty, Loading, PageHeader, Problem, StoreCard } from "@/components/console/ui";

export default function Stores() {
  const { data, loading, error } = useApi<{ stores: StoreRow[] }>("/platform/stores");
  const stores = data?.stores ?? [];
  return (
    <>
      <PageHeader title="Stores" subtitle="Each store has its own products, orders, customers and settings."
        actions={<Link href="/stores/new"><Button><Plus />Create a store</Button></Link>} />
      <Problem text={error} />
      {loading ? <Loading /> : !stores.length ? (
        <Empty title="No stores yet" text="Create your first store, then add products and set up shipping and payments in its Admin." action={<Link href="/stores/new"><Button>Create a store</Button></Link>} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{stores.map((s) => <StoreCard key={s.id} s={s} />)}</div>
      )}
    </>
  );
}
