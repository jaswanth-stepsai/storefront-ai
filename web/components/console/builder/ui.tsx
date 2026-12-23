"use client";
import { useEffect, useRef, useState } from "react";
import { DropdownMenu } from "@medusajs/ui";
import { ChevronDownMini, EllipsisHorizontal, Plus } from "@medusajs/icons";

export const cx = (...a: (string | false | undefined)[]) => a.filter(Boolean).join(" ");

// A panel width the merchant can drag, remembered on this computer.
export function useWidth(key: string, initial: number, min: number, max: number) {
  const [width, set] = useState(initial);
  useEffect(() => { const v = Number(localStorage.getItem(key)); if (v) set(Math.max(min, Math.min(max, v))); }, [key, min, max]);
  const resize = (w: number) => { const v = Math.round(Math.max(min, Math.min(max, w))); set(v); localStorage.setItem(key, String(v)); };
  return { width, resize, min, max };
}
export function Resizer({ panel, side, label }: { panel: ReturnType<typeof useWidth>; side: "left" | "right"; label: string }) {
  const drag = useRef<{ x: number; w: number } | null>(null);
  const dir = side === "left" ? 1 : -1;
  return (
    <div role="separator" aria-orientation="vertical" aria-label={label} aria-valuenow={panel.width} aria-valuemin={panel.min} aria-valuemax={panel.max} tabIndex={0} title="Drag to resize"
      className="relative z-10 -mx-[3px] w-[7px] shrink-0 cursor-col-resize touch-none after:absolute after:inset-y-0 after:left-[3px] after:w-px after:bg-ui-border-base hover:after:w-0.5 hover:after:bg-ui-border-interactive focus-visible:after:w-0.5 focus-visible:after:bg-ui-border-interactive"
      onPointerDown={(e) => { drag.current = { x: e.clientX, w: panel.width }; e.currentTarget.setPointerCapture(e.pointerId); }}
      onPointerMove={(e) => { if (drag.current) panel.resize(drag.current.w + (e.clientX - drag.current.x) * dir); }}
      onPointerUp={() => { drag.current = null; }}
      onKeyDown={(e) => { if (e.key === "ArrowLeft") panel.resize(panel.width - 20 * dir); if (e.key === "ArrowRight") panel.resize(panel.width + 20 * dir); }} />
  );
}

export function Segmented({ value, options, onChange, label }: { value: string; options: [string, React.ReactNode, string?][]; onChange: (v: string) => void; label: string }) {
  return (
    <div role="group" aria-label={label} className="flex min-w-0 flex-wrap gap-0.5 rounded-md bg-ui-bg-subtle p-0.5">
      {options.map(([v, l, title]) => (
        <button key={v} type="button" title={title} aria-pressed={value === v} onClick={() => onChange(v)}
          className={cx("flex-1 whitespace-nowrap rounded px-1.5 py-1 text-xs", value === v ? "bg-ui-bg-base font-medium shadow-borders-base" : "text-ui-fg-subtle hover:text-ui-fg-base")}>{l}</button>
      ))}
    </div>
  );
}
export const rowClass = "flex h-9 w-full min-w-0 items-center gap-2.5 rounded-md px-2 text-left text-[13px]";
export type Glyph = React.ComponentType<{ className?: string }>;
// The "..." at the end of a row. A null draws a line.
export function RowMenu({ label, items, quiet }: { label: string; items: ([string, Glyph, () => void, boolean?] | null)[]; quiet?: boolean }) {
  return (
    <DropdownMenu>
      <DropdownMenu.Trigger asChild>
        <button type="button" aria-label={`Options for ${label}`} className={cx("mr-1 shrink-0 rounded p-1 text-ui-fg-subtle hover:bg-ui-bg-base-pressed focus-visible:opacity-100 data-[state=open]:opacity-100 group-hover:opacity-100 max-lg:opacity-100", quiet && "opacity-0")}><EllipsisHorizontal /></button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Content align="end">
        {items.map((it, i) => it ? <DropdownMenu.Item key={i} disabled={it[3]} onClick={it[2]} className="gap-2">{((Mark: Glyph) => <Mark className="text-ui-fg-subtle" />)(it[1])}{it[0]}</DropdownMenu.Item> : <DropdownMenu.Separator key={i} />)}
      </DropdownMenu.Content>
    </DropdownMenu>
  );
}
// The main switch of a panel. Segmented controls are for values, tabs are for places.
export function Tabs({ value, options, onChange, label }: { value: string; options: [string, string][]; onChange: (v: string) => void; label: string }) {
  return (
    <div role="tablist" aria-label={label} className="flex shrink-0 gap-5 border-b border-ui-border-base px-4">
      {options.map(([v, l]) => (
        <button key={v} type="button" role="tab" aria-selected={value === v} onClick={() => onChange(v)}
          className={cx("-mb-px h-10 border-b-2 text-[13px]", value === v ? "border-ui-fg-base font-medium" : "border-transparent text-ui-fg-muted hover:text-ui-fg-base")}>{l}</button>
      ))}
    </div>
  );
}
// A group of settings. Closed groups are one quiet line; `summary` says what is set inside.
export function Block({ title, children, open = true, fixed, summary, action }: { title: string; children: React.ReactNode; open?: boolean; fixed?: boolean; summary?: string; action?: React.ReactNode }) {
  const [on, setOn] = useState(open);
  const show = fixed || on;
  return (
    <section className="border-b border-ui-border-base">
      <div className="flex h-11 items-center gap-2 px-4">
        {fixed ? <h3 className="flex-1 text-[13px] font-medium">{title}</h3> : (
          <button type="button" aria-expanded={on} onClick={() => setOn(!on)} className="group flex h-full min-w-0 flex-1 items-center gap-2 text-left">
            <span className={cx("flex-1 text-[13px]", show || summary ? "font-medium" : "text-ui-fg-subtle")}>{title}</span>
            {!on && summary && <span className="truncate text-xs text-ui-fg-muted">{summary}</span>}
            <span className="text-ui-fg-muted group-hover:text-ui-fg-base">{on || summary ? <ChevronDownMini className={cx("transition-transform", on && "rotate-180")} /> : <Plus />}</span>
          </button>
        )}
        {action}
      </div>
      {show && <div className="flex flex-col gap-3 px-4 pb-4">{children}</div>}
    </section>
  );
}
export const Row = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="grid min-h-8 grid-cols-[76px_minmax(0,1fr)] items-center gap-3"><span className="text-xs text-ui-fg-subtle">{label}</span>{children}</div>
);
export const Hint = ({ children }: { children: React.ReactNode }) => <p className="text-xs leading-relaxed text-ui-fg-muted">{children}</p>;
