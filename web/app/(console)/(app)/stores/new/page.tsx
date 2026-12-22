"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, Input, Label, Text } from "@medusajs/ui";
import { api } from "@/lib/api";
import { Card, PageHeader, Problem } from "@/components/console/ui";

export default function NewStore() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  async function create(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr("");
    try { const d = await api<{ store: { slug: string } }>("/platform/stores", { json: { name } }); router.push(`/stores/${d.store.slug}`); }
    catch (e) { setErr((e as Error).message); setBusy(false); }
  }
  return (
    <>
      <PageHeader title="Create a store" subtitle="Ready for products as soon as it is created." />
      <Card className="max-w-lg">
        <form onSubmit={create} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5"><Label htmlFor="n">Store name</Label><Input id="n" required autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="Acme Goods" /></div>
          <Text size="small" className="text-ui-fg-subtle">You can add storefronts to this store afterwards, or connect one you already made.</Text>
          <Problem text={err} />
          <div><Button type="submit" isLoading={busy}>Create store</Button></div>
        </form>
      </Card>
    </>
  );
}
