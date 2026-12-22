import { useState } from "react";
import { Badge, Button, Select, Text, toast } from "@medusajs/ui";
import type { StorefrontRow } from "@/lib/api";
import { api, Note, Page, Section, STORE, useApi } from "./kit";

export const Component = () => {
  const slug = STORE();
  const st = useApi<{ storefronts: { slug: string; name: string; status: string }[] }>(`/platform/stores/${slug}`);
  const all = useApi<{ storefronts: StorefrontRow[] }>("/platform/storefronts");
  const [pick, setPick] = useState("");
  const [err, setErr] = useState("");
  const mine = st.data?.storefronts ?? [];
  const others = (all.data?.storefronts ?? []).filter((f) => f.store?.slug !== slug);
  async function connect() {
    setErr("");
    try { await api(`/platform/storefronts/${pick}/link`, { method: "PUT", json: { store: slug } }); toast.success("Storefront connected"); setPick(""); st.reload(); all.reload(); } catch (e) { setErr((e as Error).message); }
  }
  return (
    <Page>
      <Section title="Storefronts" hint="Sites that sell from this store." actions={<a href={`/storefronts/new?store=${slug}`}><Button size="small">Create</Button></a>}>
        {!mine.length ? <Text size="small" className="text-ui-fg-subtle">No storefronts connected. Create one, or connect one you already made.</Text> : (
          <div className="divide-y rounded-lg border">{mine.map((f) => (
            <a key={f.slug} href={`/storefronts/${f.slug}`} className="flex items-center justify-between px-4 py-3 hover:bg-ui-bg-base-hover"><span className="txt-compact-small-plus">{f.name}</span><Badge size="2xsmall" color={f.status === "live" ? "green" : "grey"}>{f.status === "live" ? "Live" : f.status === "paused" ? "Paused" : "Draft"}</Badge></a>
          ))}</div>
        )}
      </Section>
      {others.length > 0 && (
        <Section title="Connect an existing storefront" hint="It will sell from this store. Its current connection is replaced.">
          <div className="flex max-w-xl gap-2">
            <Select value={pick} onValueChange={setPick}><Select.Trigger><Select.Value placeholder="Choose a storefront" /></Select.Trigger>
              <Select.Content>{others.map((f) => <Select.Item key={f.slug} value={f.slug}>{f.name}{f.store ? ` (now on ${f.store.name})` : " (not connected)"}</Select.Item>)}</Select.Content></Select>
            <Button variant="secondary" disabled={!pick} onClick={connect}>Connect</Button>
          </div>
          <Note text={err} />
        </Section>
      )}
    </Page>
  );
};
