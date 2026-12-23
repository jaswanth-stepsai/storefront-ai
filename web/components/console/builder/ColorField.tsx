"use client";
import { Popover } from "@medusajs/ui";
import type { Theme } from "@/lib/spec";
import { Segmented, cx } from "./ui";
import { useState } from "react";

const SITE: [string, string, keyof Theme][] = [["var(--primary)", "Main", "primary"], ["var(--accent)", "Accent", "accent"], ["var(--text)", "Text", "text"], ["var(--bg)", "Page", "background"]];
const HEX = /^#[0-9a-f]{6}$/i;
const swatch = "h-5 w-5 shrink-0 rounded border border-ui-border-base";
const field = "flex h-8 w-full min-w-0 items-center gap-2 rounded-md border border-ui-border-base bg-ui-bg-field px-1.5 text-left text-[13px] hover:bg-ui-bg-field-hover";

// Any exact color: a swatch and its code. Both can be edited.
export function HexField({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) {
  const [typed, setTyped] = useState<string | null>(null);
  const done = () => { const v = `#${(typed ?? "").replace(/^#/, "")}`; if (HEX.test(v)) onChange(v.toLowerCase()); setTyped(null); };
  return (
    <span className={field}>
      <label className={cx(swatch, "relative cursor-pointer")} style={{ background: value }}><input type="color" aria-label={label} value={HEX.test(value) ? value : "#888888"} onChange={(e) => onChange(e.target.value)} className="absolute inset-0 h-full w-full cursor-pointer opacity-0" /></label>
      <input aria-label={`${label} code`} value={typed ?? value.toUpperCase()} onChange={(e) => setTyped(e.target.value)} onBlur={done} onKeyDown={(e) => { if (e.key === "Enter") done(); }} className="w-full min-w-0 bg-transparent uppercase tabular-nums outline-none" />
    </span>
  );
}

// A color for one part: one of the site's colors, any color, or a blend of two.
export default function ColorField({ label, value, theme, onChange, blend }: { label: string; value: string; theme: Theme; onChange: (v: string) => void; blend?: boolean }) {
  const site = SITE.find(([v]) => v === value);
  const ends = value.match(/^linear-gradient\(135deg, (#[0-9a-f]{6}), (#[0-9a-f]{6})\)$/i);
  const [kind, setKind] = useState(ends ? "blend" : "one");
  const [from, to] = ends ? [ends[1], ends[2]] : [theme.primary, theme.accent];
  const mix = (a: string, b: string) => onChange(`linear-gradient(135deg, ${a}, ${b})`);
  const name = !value ? "Default" : site ? site[1] : ends ? "Blend" : HEX.test(value) ? value.toUpperCase() : "Custom";
  return (
    <Popover>
      <Popover.Trigger asChild>
        <button type="button" aria-label={`${label}: ${name}`} className={field}>
          <span className={swatch} style={{ background: site ? theme[site[2]] : value || "linear-gradient(135deg, transparent 46%, #e5484d 46%, #e5484d 54%, transparent 54%)" }} />
          <span className={cx("truncate", !value && "text-ui-fg-muted")}>{name}</span>
        </button>
      </Popover.Trigger>
      <Popover.Content align="end" className="flex w-60 flex-col gap-3 p-3">
        {blend && <Segmented label="Kind of color" value={kind} options={[["one", "One color"], ["blend", "Blend"]]} onChange={(k) => { setKind(k); if (k === "blend") mix(from, to); }} />}
        {kind === "blend" && blend ? (
          <div className="grid grid-cols-2 gap-2"><HexField label="First color" value={from} onChange={(v) => mix(v, to)} /><HexField label="Second color" value={to} onChange={(v) => mix(from, v)} /></div>
        ) : (
          <>
            <div className="grid grid-cols-4 gap-2">
              {SITE.map(([v, l, k]) => (
                <button key={v} type="button" aria-pressed={value === v} onClick={() => onChange(v)} className="flex flex-col items-center gap-1 text-[11px] text-ui-fg-subtle">
                  <span className={cx("h-8 w-full rounded border border-ui-border-base", value === v && "ring-2 ring-ui-border-interactive ring-offset-1")} style={{ background: theme[k] }} />{l}
                </button>
              ))}
            </div>
            <HexField label="Any color" value={HEX.test(value) ? value : site ? theme[site[2]] : "#888888"} onChange={onChange} />
          </>
        )}
        {value && <button type="button" onClick={() => { onChange(""); setKind("one"); }} className="self-start text-xs text-ui-fg-interactive">Back to default</button>}
      </Popover.Content>
    </Popover>
  );
}
