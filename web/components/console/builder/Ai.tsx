"use client";
import { useEffect, useRef, useState } from "react";
import { Button, Textarea } from "@medusajs/ui";
import { api } from "@/lib/api";

type Msg = { role: "user" | "assistant"; content: string };
const IDEAS = ["Make it darker and bolder", "Add a customer reviews section", "Make the buttons round and colorful", "Rewrite the About page"];

export default function Ai({ slug, busy, run }: { slug: string; busy: boolean; run: (work: () => Promise<unknown>) => Promise<boolean> }) {
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { api<{ messages: Msg[] }>(`/platform/storefronts/${slug}/chat`).then((d) => setMsgs(d.messages)).catch(() => {}); }, [slug]);
  useEffect(() => { end.current?.scrollIntoView({ block: "nearest" }); }, [msgs, busy]);
  async function send(message: string) {
    if (!message.trim() || busy) return;
    setText(""); setMsgs((m) => [...m, { role: "user", content: message }]);
    const ok = await run(async () => {
      const d = await api<{ message: string }>(`/platform/storefronts/${slug}/chat`, { json: { message } });
      setMsgs((m) => [...m, { role: "assistant", content: d.message }]);
    });
    if (!ok) setText(message);
  }
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex-1 space-y-2 overflow-y-auto p-3">
        {msgs.map((m, i) => <div key={i} className={`max-w-[92%] rounded-lg px-3 py-2 text-sm ${m.role === "user" ? "ml-auto bg-ui-bg-interactive text-ui-fg-on-color" : "bg-ui-bg-subtle"}`}>{m.content}</div>)}
        {busy && <div className="rounded-lg bg-ui-bg-subtle px-3 py-2 text-sm text-ui-fg-muted">Working on it…</div>}
        <div ref={end} />
      </div>
      {msgs.length <= 2 && <div className="flex flex-wrap gap-1.5 px-3 pb-2">{IDEAS.map((i) => <Button key={i} size="small" variant="secondary" onClick={() => send(i)} disabled={busy}>{i}</Button>)}</div>}
      <form className="flex flex-col gap-2 border-t border-ui-border-base p-3" onSubmit={(e) => { e.preventDefault(); send(text); }}>
        <Textarea rows={2} aria-label="Ask for a change" value={text} onChange={(e) => setText(e.target.value)} placeholder="Tell me what to change…" disabled={busy}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(text); } }} />
        <Button type="submit" size="small" disabled={busy || !text.trim()}>Send</Button>
      </form>
    </div>
  );
}

// Ask AI for one thing: rewrite this section, add one, or write a page.
export type Write = (o: { section?: string; kind?: "page"; request: string }) => Promise<boolean>;
export function AskAi({ label, placeholder, button, send }: { label: string; placeholder: string; button: string; send: (request: string) => Promise<boolean> }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  async function go() {
    if (!text.trim() || busy) return;
    setBusy(true);
    if (await send(text.trim())) setText("");
    setBusy(false);
  }
  return (
    <div className="flex flex-col gap-2">
      <Textarea rows={2} aria-label={label} placeholder={placeholder} value={text} disabled={busy} className="min-h-8 text-[13px] [field-sizing:content]" onChange={(e) => setText(e.target.value)} />
      <Button type="button" size="small" variant="secondary" isLoading={busy} disabled={!text.trim()} onClick={go}>{button}</Button>
    </div>
  );
}
