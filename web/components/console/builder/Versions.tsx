"use client";
import { useEffect, useState } from "react";
import { Button, Drawer, Input, Text } from "@medusajs/ui";
import { Trash } from "@medusajs/icons";
import { api, useApi } from "@/lib/api";
import { Icon } from "./fields";

type Version = { id: string; note: string; kind: "auto" | "saved" | "published"; created_at: string };
const when = (s: string) => new Date(s).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

// Saved drafts, what was published, and recent changes. Loading one only changes the draft.
export default function Versions({ slug, open, onClose, run, busy, flush }: { slug: string; open: boolean; onClose: () => void; run: (w: () => Promise<unknown>) => Promise<boolean>; busy: boolean; flush: () => Promise<void> }) {
  const { data, reload, error } = useApi<{ versions: Version[] }>(`/platform/storefronts/${slug}/versions`);
  const [name, setName] = useState("");
  const [err, setErr] = useState("");
  useEffect(() => { if (open) { setName(`Draft ${when(new Date().toISOString())}`); setErr(""); reload(); } }, [open, reload]);
  const post = (json: object) => api(`/platform/storefronts/${slug}/versions`, { json });
  async function act(work: () => Promise<unknown>) { setErr(""); try { await work(); await reload(); } catch (e) { setErr((e as Error).message); } }
  const list = (kind: Version["kind"], title: string, empty: string) => {
    const rows = (data?.versions ?? []).filter((v) => v.kind === kind);
    return (
      <section className="flex flex-col gap-2">
        <Text size="small" weight="plus">{title}</Text>
        {!rows.length && <Text size="small" className="text-ui-fg-muted">{empty}</Text>}
        {rows.map((v) => (
          <div key={v.id} className="flex items-center gap-2 rounded-md border border-ui-border-base p-2">
            <div className="min-w-0 flex-1"><div className="truncate text-sm" title={v.note}>{v.note}</div><div className="text-xs text-ui-fg-muted">{when(v.created_at)}</div></div>
            <Button size="small" variant="secondary" disabled={busy} onClick={async () => { if (await run(() => post({ id: v.id }))) onClose(); }}>Use</Button>
            {kind === "saved" && <Icon label="Delete saved draft" onClick={() => act(() => post({ remove: v.id }))}><Trash /></Icon>}
          </div>
        ))}
      </section>
    );
  };
  return (
    <Drawer open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <Drawer.Content>
        <Drawer.Header><Drawer.Title>Drafts and history</Drawer.Title></Drawer.Header>
        <Drawer.Body className="flex flex-col gap-6 overflow-y-auto">
          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (name.trim()) act(async () => { await flush(); await post({ save: name }); }); }}>
            <Input aria-label="Name for this draft" value={name} onChange={(e) => setName(e.target.value)} />
            <Button type="submit" disabled={!name.trim()}>Save draft</Button>
          </form>
          {(err || error) && <Text className="text-ui-fg-error" role="alert">{err || error}</Text>}
          <Text size="small" className="text-ui-fg-subtle">"Use" puts a version into your draft. Your live site changes only when you publish.</Text>
          {list("saved", "Saved drafts", "Nothing saved yet.")}
          {list("published", "Published", "Nothing published yet.")}
          {list("auto", "Recent changes", "No changes yet.")}
        </Drawer.Body>
      </Drawer.Content>
    </Drawer>
  );
}
