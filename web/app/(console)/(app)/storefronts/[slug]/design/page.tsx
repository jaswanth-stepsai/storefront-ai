"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { use, useEffect, useState } from "react";
import { Button, DropdownMenu, IconButton, Text, usePrompt } from "@medusajs/ui";
import { ArrowLeft, ArrowUturnLeft, ClockSolid, EllipsisHorizontal } from "@medusajs/icons";
import { api } from "@/lib/api";
import Preview, { type Picked } from "@/components/console/Preview";
import Ai, { type Write } from "@/components/console/builder/Ai";
import { CmsNav, CmsPanel } from "@/components/console/builder/Cms";
import Inspector, { COMPONENTS, type Selection } from "@/components/console/builder/Inspector";
import type { Own, SavedLayout } from "@/components/console/builder/MyLayouts";
import Layers from "@/components/console/builder/Layers";
import Versions from "@/components/console/builder/Versions";
import { useDesign } from "@/components/console/builder/useDesign";
import { SELECTOR } from "@/components/console/builder/outline";
import { Resizer, Segmented, Tabs, cx, useWidth } from "@/components/console/builder/ui";
import { Pick, type Catalog } from "@/components/console/builder/fields";
import { useApi } from "@/lib/api";
import type { Section } from "@/lib/spec";


const touch = "max-lg:h-10 max-lg:w-10"; // big enough for a finger

export default function Design({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const design = useDesign(slug);
  const { spec, change, preview, remote } = design;
  const catalog = useApi<Catalog>("/platform/design").data;
  const saved = useApi<{ layouts: SavedLayout[] }>("/platform/layouts");
  const [mode, setMode] = useState("design");
  const [left, setLeft] = useState("layers");
  const [area, setArea] = useState("page"); // content: "page" is the page shown, anything else a part of every page
  const [openId, setOpenId] = useState<string>(); // content: the section whose words are open
  const router = useRouter();
  const start = useSearchParams(); // coming back from making a layout: the same part is open again
  const [page, setPage] = useState(start.get("page") ?? "");
  const [view, setView] = useState("page"); // which panel a small screen shows
  const [editing, setEditing] = useState(true);
  const [selection, setSelection] = useState<Selection>(() => { const id = start.get("section"), part = start.get("part"); return id ? { kind: "section", id } : part && COMPONENTS[part] ? { kind: "component", key: part } : { kind: "theme" }; });
  const [versions, setVersions] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const prompt = usePrompt();
  const leftPanel = useWidth("sf-left", 260, 210, 440);
  const rightPanel = useWidth("sf-right", 320, 270, 520);

  async function run(work: () => Promise<unknown>) {
    setBusy(true); setErr("");
    let ok = true;
    try { await remote(work); } catch (e) { setErr((e as Error).message); ok = false; }
    setBusy(false);
    return ok;
  }
  const post = (path: string, json: object) => api(`/platform/storefronts/${slug}/${path}`, { json });
  const shuffle = (what: string) => { if (!busy) run(() => post("shuffle", { what })); };
  const applyStyle = (preset: string, layouts: boolean) => { if (!busy) run(() => post("shuffle", { preset, layouts })); };
  const applyTemplate = (template: string) => { if (!busy) { goTo(""); run(() => post("shuffle", { template })); } };
  // AI works on the page that is open, and what it made is opened next
  const write: Write = async (o) => {
    let made: { section?: string; page?: string } = {};
    const ok = await run(async () => { made = await post("write", { ...o, page: o.kind ? undefined : custom?.slug }); });
    if (ok && made.page) goTo(`/pages/${made.page}`);
    if (ok && made.section) { if (mode === "content") setOpenId(made.section); else setSelection({ kind: "section", id: made.section }); }
    return ok;
  };
  // layouts the merchant described; they are kept for all of their storefronts
  const own: Own = {
    list: saved.data?.layouts ?? [],
    // our last change is saved first, because that page works from the saved draft
    open: async (on, from) => { await design.flush(); router.push(`/storefronts/${slug}/design/layout?${new URLSearchParams({ ...on, page, ...(from && { from }) })}`); },
    use: (l, on) => {
      if (!spec) return;
      const pickIt = (s: Section) => (s.id === on.section ? { ...s, variant: l.data.base, mine: l.id } : s);
      const next = { ...spec, custom: { ...spec.custom, [l.id]: l.data } };
      change(on.part ? { ...next, layout: { ...spec.layout, [on.part]: l.data.base }, mine: { ...spec.mine, [on.part]: l.id } }
        : { ...next, sections: spec.sections.map(pickIt), pages: spec.pages.map((p) => ({ ...p, sections: p.sections.map(pickIt) })) });
    },
    remove: async (id) => { try { await api(`/platform/layouts/${id}`, { method: "DELETE" }); await saved.reload(); } catch (e) { setErr((e as Error).message); } },
  };
  async function publish() {
    if (await prompt({ title: "Publish your changes?", description: "Shoppers will see your draft right away.", confirmText: "Publish", cancelText: "Not yet", variant: "confirmation" })) run(() => post("publish", {}));
  }
  async function discard() {
    if (await prompt({ title: "Discard unpublished changes?", description: "Your draft goes back to what is live now. Saved drafts are kept.", confirmText: "Discard", cancelText: "Keep draft" })) run(() => post("publish", { discard: true }));
  }

  useEffect(() => {
    const keys = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== "z" || (e.target as Element).closest("input, textarea, select")) return;
      e.preventDefault(); if (e.shiftKey) design.redo(); else design.undo();
    };
    window.addEventListener("keydown", keys);
    return () => window.removeEventListener("keydown", keys);
  }, [design]);

  const custom = spec?.pages.find((p) => `/pages/${p.slug}` === page);
  const sections = !spec ? null : page === "" ? spec.sections : custom?.sections ?? null;
  const setSections = (l: Section[]) => spec && change(custom ? { ...spec, pages: spec.pages.map((p) => (p === custom ? { ...p, sections: l } : p)) } : { ...spec, sections: l });
  const section = selection.kind === "section" ? sections?.find((s) => s.id === selection.id) : undefined;
  const goTo = (p: string) => { setPage(p); setSelection({ kind: "theme" }); setArea("page"); setOpenId(undefined); };
  // the section being worked on stays open when moving between Design and Content
  function switchTo(m: string) {
    if (m === "content" && selection.kind === "section") { setArea("page"); setOpenId(selection.id); }
    if (m === "design" && area === "page" && openId) setSelection({ kind: "section", id: openId });
    setMode(m); setView("tools");
  }

  function pick(p: Picked) {
    if (mode === "content") {
      const part = p.component === "announcement" ? "announcement" : p.component === "footer" ? "footer" : p.component === "header" ? (p.part === "logo" ? "brand" : "menu") : "page";
      setArea(part); setOpenId(part === "page" ? p.section : undefined); setView("props");
      if (left === "ai") setLeft("layers");
      return;
    }
    const name = p.component === "productCard" ? "card" : p.component;
    // things that exist once or everywhere select themselves; anything else inside a section selects the section
    if (name && COMPONENTS[name] && (name !== "heading" && name !== "productList" || !p.section)) setSelection({ kind: "component", key: name, part: p.part });
    else if (p.section) setSelection({ kind: "section", id: p.section });
    else setSelection({ kind: "theme" });
    setMode("design"); setLeft("layers"); setView("props");
  }

  const pages: [string, string][] = [["", "Home"], ["/products", "Shop"], ["/collections", "Collections"], ["/p", "Product page"], ...(spec?.pages ?? []).map((p) => [`/pages/${p.slug}`, p.title] as [string, string]), ["/search", "Search"], ["/cart", "Cart"], ["/account", "Account"]];
  const selected = selection.kind === "section" ? `#s-${selection.id}` : selection.kind === "component" ? SELECTOR[selection.key] ?? "" : "";
  const written = area === "page" ? (openId ? `#s-${openId}` : "") : { announcement: ".an", brand: ".hd", menu: ".hd", footer: ".ft", social: ".ft" }[area] ?? "";
  const ready = spec && catalog && preview;

  return (
    <div className="relative flex h-dvh min-h-0 flex-col overflow-hidden bg-ui-bg-base">
      <header className="flex flex-wrap items-center gap-x-2 gap-y-2 border-b border-ui-border-base px-3 py-2 lg:gap-x-3">
        <IconButton asChild variant="transparent" aria-label="Back" title="Back" className={touch}><Link href={`/storefronts/${slug}`}><ArrowLeft /></Link></IconButton>
        <div className="min-w-0 flex-1 md:w-44 md:flex-none lg:order-1"><Pick label="Page shown" value={page} options={pages} onChange={goTo} /></div>
        <div className="flex gap-2 max-md:order-last max-md:w-full lg:gap-3">
          <div className="flex-1 md:w-40"><Segmented label="Editor" value={mode} options={[["design", "Design"], ["content", "Content"]]} onChange={switchTo} /></div>
          <div className="flex-1 md:w-32"><Segmented label="What a click does" value={editing ? "edit" : "try"} options={[["edit", "Edit", "A click selects"], ["try", "Try it", "A click works like for shoppers"]]} onChange={(v) => setEditing(v === "edit")} /></div>
        </div>
        <div className="ml-auto flex items-center justify-end gap-x-1 lg:order-2 lg:gap-x-2">
          <span className="mr-1 text-xs text-ui-fg-muted max-lg:sr-only" role="status">
            {design.state === "saving" ? "Saving draft…" : design.state === "error" ? "Not saved" : design.unpublished ? "Draft saved · not published" : "Live site is up to date"}
          </span>
          <IconButton variant="transparent" title="Undo" aria-label="Undo" className={touch} disabled={!design.canUndo || busy} onClick={design.undo}><ArrowUturnLeft /></IconButton>
          <IconButton variant="transparent" title="Redo" aria-label="Redo" className={touch} disabled={!design.canRedo || busy} onClick={design.redo}><ArrowUturnLeft className="-scale-x-100" /></IconButton>
          <a href={`/s/${slug}`} target="_blank" rel="noreferrer" className="mx-1 text-sm text-ui-fg-interactive max-lg:hidden">View live</a>
          <Button size="small" variant="secondary" aria-label="Drafts and history" className="max-lg:hidden" onClick={() => setVersions(true)}><ClockSolid /><span className="max-xl:hidden">Drafts and history</span></Button>
          {design.unpublished && <Button size="small" variant="transparent" className="max-lg:hidden" disabled={busy} onClick={discard}>Discard</Button>}
          <DropdownMenu>
            <DropdownMenu.Trigger asChild><IconButton variant="transparent" aria-label="More" title="More" className={cx(touch, "lg:hidden")}><EllipsisHorizontal /></IconButton></DropdownMenu.Trigger>
            <DropdownMenu.Content align="end">
              <DropdownMenu.Item onClick={() => setVersions(true)}>Drafts and history</DropdownMenu.Item>
              <DropdownMenu.Item asChild><a href={`/s/${slug}`} target="_blank" rel="noreferrer">View live</a></DropdownMenu.Item>
              <DropdownMenu.Item disabled={!design.unpublished || busy} onClick={discard}>Discard changes</DropdownMenu.Item>
            </DropdownMenu.Content>
          </DropdownMenu>
          <Button size="small" className="max-lg:h-10 max-lg:px-4" disabled={!design.unpublished || busy} onClick={publish}>Publish</Button>
        </div>
      </header>
      {(err || design.error) && <Text className="border-b border-ui-border-base px-4 py-2 text-ui-fg-error" role="alert">{err || design.error}{design.conflict && <span className="ml-3 inline-flex gap-2"><Button size="small" variant="secondary" onClick={() => design.settle(false)}>Load the other version</Button><Button size="small" variant="secondary" onClick={() => design.settle(true)}>Keep mine</Button></span>}</Text>}

      {!ready ? <Text className="p-6 text-ui-fg-muted">Loading…</Text> : (
        <div className="flex min-h-0 flex-1">
          <aside aria-label={mode === "design" ? "Page layers" : "Site content"} className={cx("flex min-h-0 shrink-0 flex-col max-lg:!w-full", view !== "tools" && "max-lg:hidden")} style={{ width: leftPanel.width }}>
            <Tabs label="Left panel" value={left} options={[["layers", mode === "design" ? "Layers" : "Content"], ["ai", "Ask AI"]]} onChange={setLeft} />
            {left === "ai" ? <Ai slug={slug} busy={busy} run={run} /> : (
              <div inert={busy} className="min-h-0 flex-1 overflow-y-auto">
                {mode === "design"
                  ? <Layers write={write} catalog={catalog} page={page} sections={sections} set={setSections} selection={selection} select={(x) => { setSelection(x); if (x.kind !== "theme") setView("props"); }} />
                  : <CmsNav catalog={catalog} write={write} spec={spec} change={change} page={page} area={area} openPage={(p) => { goTo(p); setView("props"); }} openArea={(a) => { setArea(a); setOpenId(undefined); setView("props"); }} />}
              </div>
            )}
          </aside>
          <div className="contents max-lg:hidden"><Resizer panel={leftPanel} side="left" label="Resize left panel" /></div>
          <div className={cx("flex min-h-0 min-w-0 flex-1", view !== "page" && "max-lg:hidden")}><Preview src={`/s/${preview}${page}`} editing={editing} rev={design.rev} selected={mode === "design" ? selected : written} onPick={pick} /></div>
          <div className="contents max-lg:hidden"><Resizer panel={rightPanel} side="right" label="Resize right panel" /></div>
          <aside aria-label="Properties" className={cx("min-h-0 shrink-0 overflow-y-auto overflow-x-hidden max-lg:!w-full", view !== "props" && "max-lg:hidden")} style={{ width: rightPanel.width }}>
            <div inert={busy}>
              {mode === "design" ? (
                <Inspector spec={spec} change={change} catalog={catalog} slug={slug} selection={selection} select={setSelection} section={section}
                  editSection={(s) => sections && setSections(sections.map((o) => (o.id === s.id ? s : o)))} shuffle={shuffle} applyStyle={applyStyle} applyTemplate={applyTemplate} write={write} own={own}
                  openContent={(a) => { setMode("content"); setLeft("layers"); setArea(a); setOpenId(undefined); setView("props"); }} />
              ) : (
                <CmsPanel key={area} write={write} spec={spec} change={change} catalog={catalog} slug={slug} page={page} area={area} openId={openId} setOpenId={setOpenId}
                  onDesign={(id) => { setMode("design"); setLeft("layers"); setSelection({ kind: "section", id }); setView("props"); }} />
              )}
            </div>
          </aside>
        </div>
      )}
      {ready && (
        <nav aria-label="Editor panels" className="border-t border-ui-border-base p-2 lg:hidden">
          <Segmented label="Panel" value={view} onChange={setView}
            options={mode === "design" ? [["tools", "Layers and AI"], ["page", "Page"], ["props", "Design"]] : [["tools", "Content"], ["page", "Page"], ["props", "Edit"]]} />
        </nav>
      )}
      <Versions slug={slug} open={versions} onClose={() => setVersions(false)} run={run} busy={busy} flush={design.flush} />
    </div>
  );
}
