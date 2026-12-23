"use client";
import { use, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft } from "@medusajs/icons";
import { Button, IconButton, Input, Text, Textarea, usePrompt } from "@medusajs/ui";
import Preview from "@/components/console/Preview";
import type { Catalog } from "@/components/console/builder/fields";
import type { SavedLayout } from "@/components/console/builder/MyLayouts";
import { PAGE_OF, SELECTOR, outlineOf } from "@/components/console/builder/outline";
import { Resizer, Segmented, cx, useWidth } from "@/components/console/builder/ui";
import { api, useApi, type StorefrontRow } from "@/lib/api";
import type { Spec } from "@/lib/spec";

type Line = { role: "user" | "assistant"; content: string; version?: Version };
type Version = { id: string; name: string; how: "same" | "restyle" | "new"; n: number };
const IDEAS = ["Big picture on one side, words in a panel over its edge", "Everything in one compact row", "One large item first, the rest small beside it"];

// Making a layout by talking about it. Each round is only a preview; the design changes when the merchant saves.
export default function MakeLayout({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const search = useSearchParams(), router = useRouter(), prompt = usePrompt();
  const section = search.get("section") ?? undefined, part = search.get("part") ?? undefined, from = search.get("from") ?? undefined;
  const front = useApi<{ storefront: Omit<StorefrontRow, "spec"> & { spec: Spec; draft: Spec | null; preview_slug: string } }>(`/platform/storefronts/${slug}`);
  const catalog = useApi<Catalog>("/platform/design").data;
  const mine = useApi<{ layouts: SavedLayout[] }>("/platform/layouts").data?.layouts.find((l) => l.id === from);
  const [lines, setLines] = useState<Line[]>([]);
  const [shown, setShown] = useState<Version | null>(null);
  const [text, setText] = useState("");
  const [name, setName] = useState<string | null>(null); // null: the name AI suggested
  const [keep, setKeep] = useState("update"); // changing a saved layout: update it, or save another
  const [busy, setBusy] = useState("");
  const [err, setErr] = useState("");
  const [view, setView] = useState("chat");
  const panel = useWidth("sf-layout", 360, 280, 560);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ block: "nearest" }); }, [lines, busy]);
  const unsaved = lines.some((l) => l.version) && busy !== "save";
  useEffect(() => {
    if (!unsaved) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [unsaved]);

  const f = front.data?.storefront, spec = f && (f.draft ?? f.spec);
  const type = section ? [...(spec?.sections ?? []), ...(spec?.pages ?? []).flatMap((p) => p.sections)].find((s) => s.id === section)?.type : undefined;
  const label = section ? catalog?.sections[type ?? ""]?.label : catalog?.layouts[part ?? ""]?.label;
  const page = section ? search.get("page") ?? "" : PAGE_OF[part ?? ""] ?? "";
  const selector = section ? `#s-${section}` : SELECTOR[part ?? ""] ?? "";
  const back = `/storefronts/${slug}/design?${new URLSearchParams({ page: search.get("page") ?? "", ...(section ? { section } : { part: part ?? "" }) })}`;
  const version = shown?.id ?? from;
  const src = f && `/s/${f.preview_slug}${version ? `~${version}` : ""}${page}`;
  const title = name ?? (mine && keep === "update" ? mine.name : shown?.name) ?? "";

  async function send(message: string) {
    const said = message.trim();
    if (!said || busy) return;
    const talk = [...lines, { role: "user" as const, content: said }];
    setLines(talk); setText(""); setErr(""); setBusy("make");
    try {
      const d = await api<{ id?: string; name: string; how: Version["how"] | "answer"; message: string }>(`/platform/storefronts/${slug}/layout`, { json: { section, part, from: version, outline: outlineOf(selector), talk: talk.map(({ role, content }) => ({ role, content })) } });
      const made: Version | undefined = d.id && d.how !== "answer" ? { id: d.id, name: d.name, how: d.how, n: lines.filter((l) => l.version).length + 1 } : undefined;
      setLines([...talk, { role: "assistant", content: d.message, version: made }]);
      if (made) { setShown(made); setView("preview"); }
    } catch (e) { setLines(lines); setText(said); setErr((e as Error).message); }
    setBusy("");
  }
  async function save(here: boolean) {
    if (!shown || busy) return;
    setBusy("save"); setErr("");
    try {
      await api("/platform/layouts", { json: { id: shown.id, name: title, replace: mine && keep === "update" ? mine.id : undefined, use: here ? slug : undefined } });
      router.push(back);
    } catch (e) { setErr((e as Error).message); setBusy(""); }
  }
  async function leave() {
    if (!unsaved || await prompt({ title: "Leave without saving?", description: "The layouts you made here will be lost.", confirmText: "Leave", cancelText: "Stay" })) router.push(back);
  }

  if (front.error) return <Text className="p-6 text-ui-fg-error" role="alert">{front.error}</Text>;
  if (!f || !src || !catalog) return <Text className="p-6 text-ui-fg-muted">Loading…</Text>;
  if (!label) return <div className="p-6"><Text className="mb-3">This part of the page doesn&apos;t exist anymore.</Text><Button size="small" variant="secondary" onClick={() => router.push(back)}>Back to design</Button></div>;
  const builtIn = shown?.how === "same";
  return (
    <div className="flex h-dvh min-h-0 flex-col overflow-hidden bg-ui-bg-base">
      <header className="flex flex-wrap items-center gap-2 border-b border-ui-border-base px-3 py-2">
        <IconButton variant="transparent" aria-label="Back to design" title="Back to design" className="max-lg:h-10 max-lg:w-10" onClick={leave}><ArrowLeft /></IconButton>
        <h1 className="min-w-0 flex-1 truncate text-sm font-medium">{mine ? "Change layout" : "New layout"}: {label}</h1>
        {shown && !builtIn && (
          <>
            {mine && <div className="w-56"><Segmented label="How to save" value={keep} options={[["update", "Update it"], ["new", "Save as new"]]} onChange={setKeep} /></div>}
            <Input size="small" aria-label="Layout name" placeholder="Name" maxLength={40} className="w-44" value={title} onChange={(e) => setName(e.target.value)} />
            <Button size="small" variant="secondary" disabled={!!busy || !title.trim()} onClick={() => save(false)}>Save only</Button>
          </>
        )}
        <Button size="small" isLoading={busy === "save"} disabled={!shown || !!busy || (!builtIn && !title.trim())} onClick={() => save(true)}>{builtIn ? "Use this layout" : "Save and use"}</Button>
      </header>
      {err && <Text className="border-b border-ui-border-base px-4 py-2 text-ui-fg-error" role="alert">{err}</Text>}
      <div className="flex min-h-0 flex-1">
        <section aria-label="Describe the layout" className={cx("flex min-h-0 shrink-0 flex-col max-lg:!w-full", view !== "chat" && "max-lg:hidden")} style={{ width: panel.width }}>
          <div className="flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
            <p className="text-sm text-ui-fg-subtle">{mine ? "What should be different?" : "Where should things sit, how big, in what order?"} Your site stays as it is until you save.</p>
            {!lines.length && !mine && <div className="flex flex-col items-start gap-1.5">{IDEAS.map((i) => <button key={i} type="button" onClick={() => send(i)} className="rounded-md bg-ui-bg-subtle px-3 py-2 text-left text-[13px] hover:bg-ui-bg-subtle-hover">{i}</button>)}</div>}
            {lines.map((l, i) => (
              <div key={i} className={cx("w-fit max-w-[92%] rounded-lg px-3 py-2 text-sm", l.role === "user" ? "ml-auto bg-ui-bg-interactive text-ui-fg-on-color" : "bg-ui-bg-subtle")}>
                {l.content}
                {l.version && <button type="button" aria-pressed={shown?.id === l.version.id} disabled={!!busy} onClick={() => { setShown(l.version!); setView("preview"); }} className={cx("mt-2 block text-xs font-medium", shown?.id === l.version.id ? "text-ui-fg-muted" : "text-ui-fg-interactive")}>{shown?.id === l.version.id ? `Version ${l.version.n}, shown now` : `Go back to version ${l.version.n}`}</button>}
              </div>
            ))}
            {busy === "make" && <div className="w-fit rounded-lg bg-ui-bg-subtle px-3 py-2 text-sm text-ui-fg-muted" role="status">Working on it… A new layout can take a minute or two.</div>}
            <div ref={end} />
          </div>
          <form className="flex flex-col gap-2 border-t border-ui-border-base p-3" onSubmit={(e) => { e.preventDefault(); send(text); }}>
            <Textarea rows={3} aria-label="Your message" placeholder={shown || mine ? "Make the picture bigger, put the button under it…" : "Describe the layout"} value={text} disabled={!!busy} onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(text); } }} />
            <Button type="submit" size="small" variant="secondary" disabled={!text.trim() || !!busy}>Send</Button>
          </form>
        </section>
        <div className="contents max-lg:hidden"><Resizer panel={panel} side="left" label="Resize conversation" /></div>
        <div className={cx("relative flex min-h-0 min-w-0 flex-1", view !== "preview" && "max-lg:hidden")}>
          <Preview src={src} editing rev={0} selected={selector} onPick={() => {}} />
          {busy === "make" && <div className="pointer-events-none absolute inset-x-0 top-0 h-0.5 animate-pulse bg-ui-bg-interactive" aria-hidden="true" />}
        </div>
      </div>
      <nav aria-label="Panels" className="border-t border-ui-border-base p-2 lg:hidden"><Segmented label="Panel" value={view} onChange={setView} options={[["chat", "Describe"], ["preview", "Preview"]]} /></nav>
    </div>
  );
}
