"use client";
import { use, useEffect, useRef, useState } from "react";
import { Button, Text, Textarea } from "@medusajs/ui";
import { api, day, useApi, type StorefrontRow } from "@/lib/api";
import Preview from "@/components/console/Preview";
import SpecEditor from "@/components/console/SpecEditor";

type Msg = { role: "user" | "assistant"; content: string };
const IDEAS = ["Make it darker and bolder", "Add a customer reviews section", "Add 3 new products", "Rewrite the About page to tell our story", "Add a Sale collection and banner"];
const PAGES: [string, string][] = [["", "Home"], ["/products", "Shop"], ["/collections", "Collections"], ["/pages/about", "About"], ["/pages/contact", "Contact"], ["/pages/faq", "FAQ"], ["/cart", "Cart"], ["/account", "Account"]];

export default function Design({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const [tab, setTab] = useState<"chat" | "edit" | "history">("chat");
  const [spec, setSpec] = useState<any>(null);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [rev, setRev] = useState(0);
  const [page, setPage] = useState("");
  const end = useRef<HTMLDivElement>(null);
  const hist = useApi<{ versions: { id: string; note: string; created_at: string }[] }>(`/platform/storefronts/${slug}/versions`);

  useEffect(() => { if (!dirty) api<{ storefront: StorefrontRow }>(`/platform/storefronts/${slug}`).then((d) => setSpec(d.storefront.spec)).catch(() => {}); }, [slug, rev]); // eslint-disable-line react-hooks/exhaustive-deps
  async function save() {
    setSaving(true); setErr("");
    try { await api(`/platform/storefronts/${slug}`, { method: "PATCH", json: { spec } }); setDirty(false); setRev((x) => x + 1); hist.reload(); } catch (e) { setErr((e as Error).message); }
    setSaving(false);
  }
  useEffect(() => { api<{ messages: Msg[] }>(`/platform/storefronts/${slug}/chat`).then((d) => setMsgs(d.messages)).catch(() => {}); }, [slug]);
  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs, busy]);

  async function send(message: string) {
    if (!message.trim() || busy) return;
    setBusy(true); setErr(""); setText("");
    setMsgs((m) => [...m, { role: "user", content: message }]);
    try {
      const d = await api<{ message: string }>(`/platform/storefronts/${slug}/chat`, { json: { message } });
      setMsgs((m) => [...m, { role: "assistant", content: d.message }]);
      setRev((x) => x + 1); hist.reload();
    } catch (e) { setErr((e as Error).message); }
    setBusy(false);
  }
  async function restore(id: string) {
    await api(`/platform/storefronts/${slug}/versions`, { json: { id } }).catch(() => {});
    setRev((x) => x + 1); hist.reload();
  }
  return (
    <div className="flex h-screen min-h-0">
      <section className="flex w-[400px] shrink-0 flex-col border-r border-ui-border-base bg-ui-bg-base">
        <div className="flex border-b border-ui-border-base">
          {([["chat", "Ask AI"], ["edit", "Edit"], ["history", "History"]] as const).map(([t, l]) => <button key={t} onClick={() => setTab(t)} className={`flex-1 px-3 py-3 text-sm ${tab === t ? "border-b-2 border-ui-fg-base font-medium" : "text-ui-fg-subtle"}`}>{l}</button>)}
        </div>
        {tab === "edit" ? (
          spec ? <SpecEditor spec={spec} onChange={(x) => { setSpec(x); setDirty(true); }} onSave={save} saving={saving} dirty={dirty} page={page} setPage={setPage} /> : <Text className="p-4 text-ui-fg-muted">Loading…</Text>
        ) : tab === "chat" ? (
          <>
            <div className="flex-1 space-y-3 overflow-y-auto p-4">
              {msgs.map((m, i) => <div key={i} className={`max-w-[90%] rounded-lg px-3 py-2 text-sm ${m.role === "user" ? "ml-auto bg-ui-bg-interactive text-ui-fg-on-color" : "bg-ui-bg-subtle"}`}>{m.content}</div>)}
              {busy && <div className="rounded-lg bg-ui-bg-subtle px-3 py-2 text-sm text-ui-fg-muted">Updating your storefront…</div>}
              {err && <Text className="text-ui-fg-error" role="alert">{err}</Text>}
              <div ref={end} />
            </div>
            {msgs.length <= 2 && <div className="flex flex-wrap gap-2 px-4 pb-2">{IDEAS.map((i) => <Button key={i} size="small" variant="secondary" onClick={() => send(i)} disabled={busy}>{i}</Button>)}</div>}
            <form className="flex gap-2 border-t border-ui-border-base p-3" onSubmit={(e) => { e.preventDefault(); send(text); }}>
              <Textarea rows={2} value={text} onChange={(e) => setText(e.target.value)} placeholder="Ask for a change…" disabled={busy}
                onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(text); } }} />
              <Button type="submit" disabled={busy || !text.trim()}>Send</Button>
            </form>
          </>
        ) : (
          <div className="flex-1 space-y-2 overflow-y-auto p-4">
            <Text size="small" className="text-ui-fg-subtle">Every change is saved. Restore any earlier design.</Text>
            {(hist.data?.versions ?? []).map((v, i) => (
              <div key={v.id} className="flex items-center justify-between gap-2 rounded-md border border-ui-border-base p-2 text-sm">
                <span className="min-w-0 truncate" title={v.note}>{v.note}<br /><small className="text-ui-fg-muted">{day(v.created_at)}</small></span>
                {i === 0 ? <span className="text-ui-fg-muted">Current</span> : <Button size="small" variant="secondary" onClick={() => restore(v.id)}>Restore</Button>}
              </div>
            ))}
          </div>
        )}
      </section>
      <Preview slug={slug} page={page} rev={rev} pages={PAGES} onPage={setPage} />
    </div>
  );
}
