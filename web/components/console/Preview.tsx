"use client";
import { useEffect, useRef, useState } from "react";
import { Button } from "@medusajs/ui";

const DEVICES: [string, number][] = [["Phone", 390], ["Tablet", 768], ["Laptop", 1280]];
const ZOOMS = [0.25, 0.5, 0.75, 1, 1.25, 1.5];

// A live view of the storefront. Drag the right edge (or pick a device) to change the page width, and zoom to see it at real size.
export default function Preview({ slug, page, rev, pages, onPage }: { slug: string; page: string; rev: number; pages: [string, string][]; onPage: (p: string) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(1280);
  const [zoom, setZoom] = useState(0.75);
  const [h, setH] = useState(700);
  const drag = useRef<{ x: number; w: number } | null>(null);

  useEffect(() => {
    const ro = new ResizeObserver(() => setH(box.current?.clientHeight ?? 700));
    if (box.current) ro.observe(box.current);
    return () => ro.disconnect();
  }, []);
  useEffect(() => {
    const move = (e: PointerEvent) => { if (drag.current) setWidth(Math.max(320, Math.min(1920, Math.round(drag.current.w + (e.clientX - drag.current.x) / zoom)))); };
    const up = () => { drag.current = null; document.body.style.userSelect = ""; };
    window.addEventListener("pointermove", move); window.addEventListener("pointerup", up);
    return () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); };
  }, [zoom]);

  const src = `/s/${slug}${page}`;
  return (
    <section className="flex min-w-0 flex-1 flex-col">
      <div className="flex flex-wrap items-center gap-2 border-b border-ui-border-base bg-ui-bg-base px-3 py-2">
        <select className="rounded border border-ui-border-base bg-ui-bg-field px-2 py-1 text-sm" value={page} onChange={(e) => onPage(e.target.value)} aria-label="Page">{pages.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
        <div className="flex gap-1">{DEVICES.map(([l, w]) => <Button key={l} size="small" variant={width === w ? "primary" : "secondary"} onClick={() => setWidth(w)}>{l}</Button>)}</div>
        <label className="flex items-center gap-1 text-xs text-ui-fg-subtle">Width
          <input type="number" min={320} max={1920} value={width} onChange={(e) => setWidth(Math.max(320, Math.min(1920, Number(e.target.value) || 320)))} className="w-16 rounded border border-ui-border-base bg-ui-bg-field px-1 py-0.5 text-sm" />px</label>
        <label className="flex items-center gap-1 text-xs text-ui-fg-subtle">Zoom
          <select value={zoom} onChange={(e) => setZoom(Number(e.target.value))} className="rounded border border-ui-border-base bg-ui-bg-field px-1 py-0.5 text-sm">{ZOOMS.map((z) => <option key={z} value={z}>{Math.round(z * 100)}%</option>)}</select></label>
        <span className="flex-1" />
        <a href={src} target="_blank" rel="noreferrer"><Button size="small" variant="secondary">Open in a tab</Button></a>
      </div>
      <div ref={box} className="flex-1 overflow-auto bg-ui-bg-subtle p-4">
        <div className="flex min-w-max justify-center"><div className="relative" style={{ width: width * zoom + 12, height: Math.max(h - 32, 200) }}>
          <div style={{ width, height: (Math.max(h - 32, 200)) / zoom, transform: `scale(${zoom})`, transformOrigin: "top left" }} className="overflow-hidden rounded-md border border-ui-border-base bg-white shadow-elevation-card-rest">
            <iframe key={`${rev}-${page}`} src={src} title="Storefront preview" className="h-full w-full border-0" />
          </div>
          <div role="separator" aria-label="Drag to change width" onPointerDown={(e) => { drag.current = { x: e.clientX, w: width }; document.body.style.userSelect = "none"; e.currentTarget.setPointerCapture(e.pointerId); }}
            className="absolute right-0 top-0 flex h-full w-3 cursor-ew-resize items-center justify-center"><span className="h-10 w-1 rounded bg-ui-border-strong" /></div>
        </div>
        </div>
      </div>
    </section>
  );
}
