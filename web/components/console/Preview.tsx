"use client";
import { useEffect, useRef, useState } from "react";
import { Segmented } from "./builder/ui";

export type Picked = { section?: string; component?: string; part?: string };
const DEVICES: [string, string][] = [["1440", "Desktop"], ["768", "Tablet"], ["390", "Phone"]];

const CLICKABLE = "[data-p], [data-c], .sf-btn, input, select, textarea, .an, section.sx";
// What was clicked, in terms the editor understands.
function picked(el: Element): Picked {
  const comp = el.closest("[data-c], .sf-btn, input, select, textarea, .an");
  const name = comp?.getAttribute("data-c") ?? (comp?.matches(".sf-btn") ? "button" : comp?.matches(".an") ? "announcement" : comp ? "input" : undefined);
  return { section: el.closest("section.sx")?.id.slice(2), component: name, part: el.closest("[data-p]")?.getAttribute("data-p") ?? undefined };
}

// The page as shoppers will see it, scaled to fit. In edit mode a click selects instead of following.
export default function Preview({ src, editing, rev, selected, onPick }: { src: string; editing: boolean; rev: number; selected: string; onPick: (p: Picked) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const [size, setSize] = useState({ w: 900, h: 700 });
  const [width, setWidth] = useState(1440);
  const [typed, setTyped] = useState<string | null>(null); // the width box while someone types in it
  const [zoom, setZoom] = useState<number | null>(null); // null: fit the space
  const live = useRef({ editing, onPick, selected });
  live.current = { editing, onPick, selected };

  // on a small screen, start with the phone view
  useEffect(() => { if (window.innerWidth < 1024) setWidth(390); }, []);
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }));
    if (box.current) ro.observe(box.current);
    return () => ro.disconnect();
  }, []);
  // reload in place, so the scroll position stays where the merchant was looking
  useEffect(() => { if (rev) frame.current?.contentWindow?.location.reload(); }, [rev]);

  function mark(scroll: boolean) {
    const doc = frame.current?.contentDocument;
    if (!doc) return;
    doc.querySelectorAll("[data-sf-sel]").forEach((e) => e.removeAttribute("data-sf-sel"));
    const el = live.current.selected && live.current.editing ? doc.querySelector(live.current.selected) : null;
    el?.setAttribute("data-sf-sel", "");
    if (scroll) el?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }
  useEffect(() => mark(true), [selected, editing]); // eslint-disable-line react-hooks/exhaustive-deps

  const shown = useRef("");
  function wire() {
    const doc = frame.current?.contentDocument;
    if (!doc) return;
    const css = doc.createElement("style");
    css.textContent = "[data-sf-hover]{outline:2px dashed #3b82f6!important;outline-offset:-2px;cursor:pointer!important}[data-sf-sel]{outline:2px solid #3b82f6!important;outline-offset:-2px}";
    doc.head.appendChild(css);
    let over: Element | null = null;
    const hover = (el: Element | null) => { over?.removeAttribute("data-sf-hover"); over = el; el?.setAttribute("data-sf-hover", ""); };
    doc.addEventListener("mouseover", (e) => hover(live.current.editing ? (e.target as Element).closest(CLICKABLE) : null), true);
    doc.addEventListener("mouseleave", () => hover(null));
    doc.addEventListener("click", (e) => {
      if (!live.current.editing) return;
      e.preventDefault(); e.stopPropagation();
      live.current.onPick(picked(e.target as Element));
    }, true);
    doc.addEventListener("submit", (e) => { if (live.current.editing) e.preventDefault(); }, true);
    // another page or version: go to the part being worked on; a plain reload stays where it was
    mark(shown.current !== src); shown.current = src;
  }

  const fit = Math.min(1, Math.max(0.1, (size.w - 32) / width));
  const scale = zoom ?? fit;
  const height = Math.max(200, size.h - 72); // leaves room for the zoom control, so it never covers the page
  const step = (d: number) => setZoom(Math.min(2, Math.max(0.25, Math.round((scale + d) * 10) / 10)));
  const apply = () => { const n = Number(typed); if (typed && n) setWidth(Math.min(2560, Math.max(280, Math.round(n)))); setTyped(null); };
  const button = "h-8 min-w-8 rounded-md px-2 text-sm hover:bg-ui-bg-base-hover";
  return (
    <div className="relative flex min-h-0 min-w-0 flex-1 flex-col bg-ui-bg-subtle">
      <div className="flex flex-wrap items-center justify-center gap-3 border-b border-ui-border-base bg-ui-bg-base px-3 py-1.5">
        <div className="w-56"><Segmented label="Screen size" value={String(width)} options={DEVICES} onChange={(v) => { setWidth(Number(v)); setZoom(null); }} /></div>
        <label className="flex items-center gap-1.5 text-xs text-ui-fg-subtle">Width
          <input inputMode="numeric" value={typed ?? String(width)} onChange={(e) => setTyped(e.target.value.replace(/\D/g, ""))} onBlur={apply} onKeyDown={(e) => { if (e.key === "Enter") apply(); }}
            className="w-14 rounded border border-ui-border-base bg-ui-bg-field px-1.5 py-1 text-right text-xs text-ui-fg-base" />px</label>
      </div>
      <div ref={box} className="min-h-0 flex-1 overflow-auto">
        <div className="mx-auto mt-4 overflow-hidden rounded-md border border-ui-border-base bg-white shadow-elevation-card-rest" style={{ width: width * scale, height }}>
          <iframe ref={frame} key={src} src={src} onLoad={wire} title="Your storefront" style={{ width, height: height / scale, transform: `scale(${scale})`, transformOrigin: "top left" }} className="max-w-none border-0" />
        </div>
      </div>
      <div role="group" aria-label="Zoom" className="absolute bottom-2.5 right-4 flex items-center rounded-lg border border-ui-border-base bg-ui-bg-base p-0.5 shadow-elevation-flyout">
        <button type="button" aria-label="Zoom out" title="Zoom out" className={button} onClick={() => step(-0.1)}>−</button>
        <button type="button" aria-label="Zoom to 100%" title="Zoom to 100%" className={`${button} w-14 tabular-nums`} onClick={() => setZoom(1)}>{Math.round(scale * 100)}%</button>
        <button type="button" aria-label="Zoom in" title="Zoom in" className={button} onClick={() => step(0.1)}>+</button>
        <button type="button" aria-pressed={zoom === null} title="Fit to the space" className={`${button} ${zoom === null ? "text-ui-fg-interactive" : ""}`} onClick={() => setZoom(null)}>Fit</button>
      </div>
    </div>
  );
}
