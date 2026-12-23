"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Button, Input, Label, RadioGroup, Select, Text, Textarea } from "@medusajs/ui";
import { api, useApi } from "@/lib/api";
import { Card, PageHeader, Problem } from "@/components/console/ui";

const IDEAS = ["A small shop selling handmade ceramic mugs and plates", "Streetwear brand for skaters with bold colours", "Organic skincare for sensitive skin"];

function Form() {
  const router = useRouter();
  const preset = useSearchParams().get("store") ?? "";
  const stores = useApi<{ stores: { slug: string; name: string }[] }>("/platform/stores");
  const [name, setName] = useState("");
  const [brief, setBrief] = useState("");
  const [mode, setMode] = useState<"existing" | "new" | "later">(preset ? "existing" : "later");
  const [store, setStore] = useState(preset);
  const [newStore, setNewStore] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const list = stores.data?.stores ?? [];

  async function create(e: React.FormEvent) {
    e.preventDefault(); setErr(""); setBusy(true);
    try {
      let target: string | undefined;
      if (mode === "existing") target = store;
      if (mode === "new") target = (await api<{ store: { slug: string } }>("/platform/stores", { json: { name: newStore } })).store.slug;
      const d = await api<{ storefront: { slug: string } }>("/platform/storefronts", { json: { name: name || undefined, brief, store: target } });
      router.push(`/storefronts/${d.storefront.slug}/design`);
    } catch (e) { setErr((e as Error).message); setBusy(false); }
  }
  return (
    <>
      <PageHeader title="Create a storefront" subtitle="Describe your business. AI designs the site; you refine it by chatting." />
      <Card className="max-w-2xl">
        <form onSubmit={create} className="flex flex-col gap-5">
          <div className="flex flex-col gap-1.5"><Label htmlFor="b">What do you sell?</Label>
            <Textarea id="b" required rows={4} value={brief} onChange={(e) => setBrief(e.target.value)} placeholder="Describe your business, your customers and the style you like." />
            <div className="flex flex-wrap gap-2">{IDEAS.map((i) => <Button key={i} type="button" variant="secondary" size="small" onClick={() => setBrief(i)}>{i}</Button>)}</div></div>
          <div className="flex flex-col gap-1.5"><Label htmlFor="n">Storefront name (optional)</Label><Input id="n" value={name} onChange={(e) => setName(e.target.value)} placeholder="AI picks one if you leave this empty" /></div>
          <div className="flex flex-col gap-2"><Label>Which store does it sell from?</Label>
            <RadioGroup value={mode} onValueChange={(v) => setMode(v as typeof mode)}>
              <div className="flex items-center gap-2"><RadioGroup.Item value="existing" id="m1" disabled={!list.length} /><Label htmlFor="m1">One of my stores</Label></div>
              {mode === "existing" && <Select value={store} onValueChange={setStore}><Select.Trigger><Select.Value placeholder="Choose a store" /></Select.Trigger><Select.Content>{list.map((s) => <Select.Item key={s.slug} value={s.slug}>{s.name}</Select.Item>)}</Select.Content></Select>}
              <div className="flex items-center gap-2"><RadioGroup.Item value="new" id="m2" /><Label htmlFor="m2">A new store</Label></div>
              {mode === "new" && <Input placeholder="New store name" required value={newStore} onChange={(e) => setNewStore(e.target.value)} />}
              <div className="flex items-center gap-2"><RadioGroup.Item value="later" id="m3" /><Label htmlFor="m3">Decide later</Label></div>
            </RadioGroup>
            {mode === "later" && <Text size="small" className="text-ui-fg-subtle">You can connect a store at any time. Until then the design shows sample products.</Text>}
          </div>
          <Problem text={err} />
          <div className="flex items-center gap-3"><Button type="submit" isLoading={busy} disabled={mode === "existing" && !store}>Create storefront</Button>{busy && <Text size="small" className="text-ui-fg-subtle">Designing your storefront. This can take up to a minute.</Text>}</div>
        </form>
      </Card>
    </>
  );
}
export default function NewStorefront() { return <Suspense><Form /></Suspense>; }
