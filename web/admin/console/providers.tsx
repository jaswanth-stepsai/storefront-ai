import { useMemo, useState } from "react";
import { Badge, Button, Drawer, Input, Select, Text, toast } from "@medusajs/ui";
import { api, Note, Page, Section, STORE, useApi } from "./kit";

type Field = { key: string; label: string; secret?: boolean; optional?: boolean; hint?: string; options?: string[] };
type P = { id: string; category: "payment" | "shipping"; name: string; blurb: string; status: "ready" | "soon"; fields: Field[]; note?: string; connected: boolean; values: Record<string, string>; webhook_url?: string };

const Row = ({ p, onOpen }: { p: P; onOpen: () => void }) => (
  <div className="flex items-center gap-3 px-6 py-3">
    <div className="bg-ui-bg-subtle text-ui-fg-subtle flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-sm font-medium">{p.name.slice(0, 1)}</div>
    <div className="min-w-0 flex-1"><div className="txt-compact-small-plus truncate">{p.name}</div><Text size="small" className="text-ui-fg-subtle truncate">{p.blurb}</Text></div>
    {p.status === "soon" ? <Badge size="2xsmall" color="grey">Coming soon</Badge> : p.connected ? <Badge size="2xsmall" color="green">Connected</Badge> : null}
    {p.status === "ready" && <Button size="small" variant="secondary" onClick={onOpen}>{p.connected ? "Manage" : "Connect"}</Button>}
  </div>
);

function Connect({ p, slug, open, onClose, done }: { p: P | null; slug: string; open: boolean; onClose: () => void; done: () => void }) {
  const [v, setV] = useState<Record<string, string>>({});
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const values = { ...(p?.values ?? {}), ...v };
  async function save() {
    if (!p) return;
    setErr(""); setBusy(true);
    try { await api(`/platform/stores/${slug}/providers/${p.id}`, { method: "PUT", json: values }); toast.success(`${p.name} connected`); setV({}); done(); onClose(); } catch (e) { setErr((e as Error).message); }
    setBusy(false);
  }
  async function remove() {
    if (!p) return;
    try { await api(`/platform/stores/${slug}/providers/${p.id}`, { method: "DELETE" }); toast.success("Disconnected"); setV({}); done(); onClose(); } catch (e) { setErr((e as Error).message); }
  }
  return (
    <Drawer open={open} onOpenChange={(o) => { if (!o) { setV({}); setErr(""); onClose(); } }}>
      <Drawer.Content>
        <Drawer.Header><Drawer.Title>{p?.connected ? `Manage ${p?.name}` : `Connect ${p?.name}`}</Drawer.Title><Drawer.Description>{p?.note ?? p?.blurb}</Drawer.Description></Drawer.Header>
        <Drawer.Body className="flex flex-col gap-4 overflow-y-auto">
          {p?.fields.map((f) => (
            <div key={f.key} className="flex flex-col gap-1.5">
              <label className="txt-compact-small-plus">{f.label}{f.optional && <span className="text-ui-fg-muted"> (optional)</span>}</label>
              {f.options ? (
                <Select value={values[f.key] || f.options[0]} onValueChange={(x) => setV({ ...v, [f.key]: x })}><Select.Trigger><Select.Value /></Select.Trigger><Select.Content>{f.options.map((o) => <Select.Item key={o} value={o}>{o}</Select.Item>)}</Select.Content></Select>
              ) : <Input type={f.secret ? "password" : "text"} autoComplete="off" value={values[f.key] ?? ""} onChange={(e) => setV({ ...v, [f.key]: e.target.value })} />}
              {f.hint && <Text size="small" className="text-ui-fg-muted">{f.hint}</Text>}
            </div>
          ))}
          {p?.webhook_url && <div className="bg-ui-bg-subtle rounded-lg p-3"><Text size="small" weight="plus">Webhook address</Text><Text size="small" className="text-ui-fg-subtle break-all">Add this in your {p.name} dashboard: {p.webhook_url}</Text></div>}
          {p?.category === "payment" && <Text size="small" className="text-ui-fg-muted">After connecting, turn {p.name} on for a region in Settings, Regions, Edit.</Text>}
          {p?.category === "shipping" && <Text size="small" className="text-ui-fg-muted">After connecting, add its shipping options in Settings, Locations and shipping.</Text>}
          <Note text={err} />
        </Drawer.Body>
        <Drawer.Footer>
          {p?.connected && <Button variant="secondary" onClick={remove} className="me-auto">Disconnect</Button>}
          <Drawer.Close asChild><Button variant="secondary">Cancel</Button></Drawer.Close>
          <Button onClick={save} isLoading={busy}>{p?.connected ? "Save" : "Connect"}</Button>
        </Drawer.Footer>
      </Drawer.Content>
    </Drawer>
  );
}

export const Component = () => {
  const slug = STORE();
  const { data, reload } = useApi<{ providers: P[] }>(`/platform/stores/${slug}/providers`);
  const [tab, setTab] = useState<"payment" | "shipping">("payment");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<P | null>(null);
  const all = data?.providers ?? [];
  const list = useMemo(() => all.filter((p) => p.category === tab && p.name.toLowerCase().includes(q.toLowerCase())), [all, tab, q]);
  const ready = list.filter((p) => p.status === "ready").sort((a, b) => Number(b.connected) - Number(a.connected));
  const soon = list.filter((p) => p.status === "soon");
  const count = (c: string) => all.filter((p) => p.category === c).length;
  return (
    <Page>
      <Section title="Configuration" hint="Connect your own payments and shipping accounts. Each store has its own connections, and keys are kept encrypted and never shown again.">
        <div className="flex flex-wrap items-center gap-3">
          <div className="bg-ui-bg-subtle flex rounded-lg p-0.5">
            {(["payment", "shipping"] as const).map((t) => <button key={t} onClick={() => setTab(t)} className={`txt-compact-small-plus rounded-md px-3 py-1 ${tab === t ? "bg-ui-bg-base shadow-elevation-card-rest" : "text-ui-fg-subtle"}`}>{t === "payment" ? "Payments" : "Shipping"} · {count(t)}</button>)}
          </div>
          <div className="w-64"><Input type="search" placeholder="Search providers" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        </div>
      </Section>
      <div className="bg-ui-bg-base shadow-elevation-card-rest divide-y overflow-hidden rounded-lg">
        {ready.map((p) => <Row key={p.id} p={p} onOpen={() => setOpen(p)} />)}
        {!ready.length && <Text size="small" className="text-ui-fg-subtle px-6 py-4">No match.</Text>}
      </div>
      {soon.length > 0 && (
        <div className="bg-ui-bg-base shadow-elevation-card-rest overflow-hidden rounded-lg">
          <div className="txt-compact-small-plus px-6 py-3">More on the way</div>
          <div className="divide-y border-t">{soon.map((p) => <Row key={p.id} p={p} onOpen={() => {}} />)}</div>
        </div>
      )}
      <Connect p={open} slug={slug} open={!!open} onClose={() => setOpen(null)} done={reload} />
    </Page>
  );
};
