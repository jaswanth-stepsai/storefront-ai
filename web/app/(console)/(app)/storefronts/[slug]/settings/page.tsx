"use client";
import { useRouter } from "next/navigation";
import { use, useEffect, useState } from "react";
import { Button, Heading, Input, Label, Prompt, Select, Text, toast } from "@medusajs/ui";
import { api, useApi, type StorefrontRow } from "@/lib/api";
import { Card, Loading, PageHeader, Problem, Status } from "@/components/console/ui";

type StoreInfo = { channels: { id: string; name: string }[] };
export default function StorefrontSettings({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const router = useRouter();
  const sf = useApi<{ storefront: StorefrontRow }>(`/platform/storefronts/${slug}`);
  const stores = useApi<{ stores: { slug: string; name: string }[] }>("/platform/stores");
  const [name, setName] = useState("");
  const [store, setStore] = useState("");
  const [channel, setChannel] = useState("");
  const [channels, setChannels] = useState<{ id: string; name: string }[]>([]);
  const [err, setErr] = useState("");
  const f = sf.data?.storefront;
  useEffect(() => { if (f) { setName(f.name); setStore(f.store?.slug ?? ""); setChannel(f.sales_channel_id ?? ""); } }, [f]);
  useEffect(() => { if (store) api<StoreInfo>(`/platform/stores/${store}`).then((d) => setChannels(d.channels)).catch(() => setChannels([])); else setChannels([]); }, [store]);
  if (sf.loading || stores.loading) return <Loading />;
  if (!f) return <Problem text={sf.error || "Storefront not found."} />;

  const run = async (fn: () => Promise<unknown>, ok: string) => { setErr(""); try { await fn(); toast.success(ok); sf.reload(); } catch (e) { setErr((e as Error).message); } };
  return (
    <>
      <PageHeader title="Settings" subtitle={f.name} />
      <Card className="mb-6 max-w-xl">
        <Heading level="h3" className="mb-3">General</Heading>
        <div className="flex flex-col gap-1.5"><Label htmlFor="n">Name</Label><Input id="n" value={name} onChange={(e) => setName(e.target.value)} /></div>
        <div className="mt-4 flex items-center gap-3">
          <Button variant="secondary" onClick={() => run(() => api(`/platform/storefronts/${slug}`, { method: "PATCH", json: { name } }), "Saved")}>Save name</Button>
          <Status value={f.status} />
          <Button variant="transparent" size="small" onClick={() => run(() => api(`/platform/storefronts/${slug}`, { method: "PATCH", json: { status: f.status === "live" ? "paused" : "live" } }), f.status === "live" ? "Paused" : "Live again")}>{f.status === "live" ? "Pause site" : "Make live"}</Button>
        </div>
      </Card>
      <Card className="mb-6 max-w-xl">
        <Heading level="h3" className="mb-1">Connected store</Heading>
        <Text size="small" className="mb-3 text-ui-fg-subtle">Orders and customers from this site go to this store. Change it any time.</Text>
        <div className="flex flex-col gap-3">
          <Select value={store} onValueChange={(v) => { setStore(v); setChannel(""); }}><Select.Trigger><Select.Value placeholder="Choose a store" /></Select.Trigger><Select.Content>{(stores.data?.stores ?? []).map((s) => <Select.Item key={s.slug} value={s.slug}>{s.name}</Select.Item>)}</Select.Content></Select>
          {channels.length > 1 && <Select value={channel} onValueChange={setChannel}><Select.Trigger><Select.Value placeholder="Sales channel" /></Select.Trigger><Select.Content>{channels.map((c) => <Select.Item key={c.id} value={c.id}>{c.name}</Select.Item>)}</Select.Content></Select>}
          <div className="flex gap-2">
            <Button variant="secondary" disabled={!store} onClick={() => run(() => api(`/platform/storefronts/${slug}/link`, { method: "PUT", json: { store, sales_channel_id: channel || undefined } }), "Store connected")}>{f.store ? "Change store" : "Connect store"}</Button>
            {f.store && <Button variant="transparent" onClick={() => run(() => api(`/platform/storefronts/${slug}/link`, { method: "DELETE" }), "Disconnected")}>Disconnect</Button>}
          </div>
        </div>
      </Card>
      <Problem text={err} />
      <Card className="max-w-xl">
        <Heading level="h3" className="mb-1">Delete storefront</Heading>
        <Text size="small" className="mb-3 text-ui-fg-subtle">Removes the design and its history. The store and its orders are not touched.</Text>
        <Prompt><Prompt.Trigger asChild><Button variant="danger">Delete storefront</Button></Prompt.Trigger>
          <Prompt.Content><Prompt.Header><Prompt.Title>Delete {f.name}?</Prompt.Title><Prompt.Description>This can't be undone.</Prompt.Description></Prompt.Header>
            <Prompt.Footer><Prompt.Cancel>Cancel</Prompt.Cancel><Prompt.Action onClick={() => run(async () => { await api(`/platform/storefronts/${slug}`, { method: "DELETE" }); router.replace("/storefronts"); }, "Deleted")}>Delete</Prompt.Action></Prompt.Footer></Prompt.Content></Prompt>
      </Card>
    </>
  );
}
