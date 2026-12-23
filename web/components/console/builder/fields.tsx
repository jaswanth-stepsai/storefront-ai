"use client";
import { useEffect, useState } from "react";
import { Button, Input, Label, Switch, Text, Textarea } from "@medusajs/ui";
import { ArrowDownMini, ArrowUpMini, ChevronDownMini, ChevronUpDown, Photo, Trash } from "@medusajs/icons";
import { api } from "@/lib/api";
import { RowMenu } from "./ui";
import { Icon as ShopIcon, ICON_NAMES } from "@/components/sf/icons";
import type { Link } from "@/lib/spec";

export type Catalog = {
  layouts: Record<string, { label: string; variants: [string, string][] }>;
  sections: Record<string, { label: string; variants: [string, string][] }>;
  presets: { id: string; label: string; theme: Record<string, string> }[];
  fonts: string[]; scales: Record<string, string[]>; tones: string[];
  targets: Record<string, { label: string; parts: [string, string][] }>; labels: Record<string, string>;
  starts: Record<string, { about: string; content: object }>;
  options: Record<string, { key: string; label: string; choices: [string, string][] }[]>;
  sectionOptions: Record<string, { label: string; choices: [string, string][] }>;
  palettes: { id: string; label: string; colors: Record<string, string> }[];
  fontPairs: { label: string; headingFont: string; bodyFont: string }[];
  voices: string[]; languages: [string, string][];
  templates: { id: string; label: string; preset: string; home: { type: string; variant: string; tone: string }[] }[];
};

export const Field = ({ label, children }: { label: string; children: React.ReactNode }) => <div className="flex min-w-0 flex-col gap-1"><Label size="xsmall" className="text-ui-fg-subtle">{label}</Label>{children}</div>;
export const Pick = ({ value, options, onChange, label }: { value: string; options: [string, string][]; onChange: (v: string) => void; label?: string }) => (
  <span className="relative block min-w-0">
    <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} className="h-8 w-full min-w-0 cursor-pointer appearance-none truncate rounded-md border border-ui-border-base bg-ui-bg-field pl-2.5 pr-7 text-[13px] hover:bg-ui-bg-field-hover">{options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
    <ChevronUpDown className="pointer-events-none absolute right-1.5 top-2 text-ui-fg-muted" />
  </span>
);
export const Icon = ({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: React.ReactNode }) => (
  <button type="button" title={label} aria-label={label} disabled={disabled} onClick={(e) => { e.preventDefault(); onClick(); }} className="rounded p-1 enabled:hover:bg-ui-bg-base-hover disabled:opacity-30">{children}</button>
);

// Photos from a phone or camera are far bigger than a website needs, so they are made smaller before sending.
async function shrink(file: File): Promise<Blob> {
  if (file.type === "image/gif" || file.size < 600 * 1024) return file;
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, 2400 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  const out = await new Promise<Blob | null>((ok) => c.toBlob(ok, "image/webp", 0.85));
  // some browsers cannot write WebP and answer with a PNG
  return out && out.size < file.size ? out : file;
}

export function ImageField({ label, value, onChange, slug }: { label: string; value: string; onChange: (url: string) => void; slug: string }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  async function upload(file?: File) {
    if (!file) return;
    setBusy(true); setErr("");
    try {
      const small = await shrink(file).catch(() => { throw new Error("This file could not be read. Use a PNG, JPG, WebP or GIF picture."); });
      if (small.size > 2 * 1024 * 1024) throw new Error("This picture is too big. Use one under 2 MB.");
      const data = await new Promise<string>((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(",")[1]); r.onerror = no; r.readAsDataURL(small); });
      onChange((await api<{ url: string }>(`/platform/storefronts/${slug}/media`, { json: { data } })).url);
    } catch (e) { setErr((e as Error).message); }
    setBusy(false);
  }
  return (
    <Field label={label}>
      <div className="flex items-center gap-3 rounded-md border border-ui-border-base p-2">
        <span className="flex h-11 w-16 shrink-0 items-center justify-center overflow-hidden rounded bg-ui-bg-subtle text-ui-fg-muted">
          {value ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={value} alt="" className="h-full w-full object-cover" /> : <Photo />}
        </span>
        <label className="relative cursor-pointer text-[13px] font-medium text-ui-fg-interactive focus-within:underline hover:underline">{busy ? "Uploading…" : value ? "Replace" : "Upload picture"}
          <input type="file" aria-label={label} accept="image/png,image/jpeg,image/webp,image/gif" className="sr-only" onChange={(e) => { upload(e.target.files?.[0]); e.target.value = ""; }} /></label>
        {value && <button type="button" className="ml-auto text-[13px] text-ui-fg-muted hover:text-ui-fg-base" onClick={() => onChange("")}>Remove</button>}
      </div>
      {err && <Text size="small" className="text-ui-fg-error" role="alert">{err}</Text>}
    </Field>
  );
}

// Keeps what is typed until it is valid, then saves it, so nothing half-typed is lost or published.
export function DraftInput({ value, set, ok, hint, placeholder }: { value: string; set: (v: string) => void; ok: (v: string) => boolean; hint: string; placeholder?: string }) {
  const [text, setText] = useState(value);
  useEffect(() => setText(value), [value]); // undo and discard
  const bad = !!text && !ok(text);
  return <><Input size="small" value={text} placeholder={placeholder} aria-invalid={bad} onChange={(e) => { const v = e.target.value.trimStart(); setText(v); if (!v || ok(v)) set(v); }} />{bad && <Text size="xsmall" className="text-ui-fg-error" role="alert">{hint}</Text>}</>;
}
export const LinkInput = ({ value, set }: { value: string; set: (v: string) => void }) => <DraftInput value={value} set={set} placeholder="https://…" ok={(v) => /^https?:\/\/[^\s"'<>()\\]+\.[^\s"'<>()\\]+$/.test(v)} hint="Paste the full address, starting with https://" />;

const NAMES: Record<string, string> = { headline: "Headline", subheadline: "Text under headline", eyebrow: "Small line above", ctaLabel: "Button text", ctaHref: "Button link", title: "Title", subtitle: "Text under title", body: "Text", text: "Text", limit: "How many products", collection: "Only this collection", product: "Product name (empty shows the newest)", q: "Question", a: "Answer", buttonLabel: "Button text", name: "Name", role: "Role", value: "Number", label: "Label", quote: "Quote", email: "Email", phone: "Phone", address: "Address", hours: "Opening hours", caption: "Caption", video: "Video link (YouTube, Vimeo or a video file)", end: "Ends on", columns: "Columns", image: "Image", ctaLabel2: "Second button text", price: "Price", note: "Beside the price", list: "What is included, one per line", best: "Recommend this one", rows: "Rows, one per line, with | between cells", before: "First picture", after: "Second picture", beforeLabel: "Name of the first picture", afterLabel: "Name of the second picture", date: "When", sort: "Order", hideSoldOut: "Hide sold out products" };
const LONG = new Set(["headline", "title", "body", "text", "a", "quote", "subheadline", "address", "list", "rows", "hours"]);

// Edits any piece of section content by its kind.
export type PageRef = { slug: string; title: string };
export function Value({ k, v, set, slug, pages }: { k: string; v: any; set: (v: any) => void; slug: string; pages: PageRef[] }) {
  const label = NAMES[k] ?? k;
  if (k === "ctaHref" || k === "ctaHref2") return <Field label={k === "ctaHref" ? "Button goes to" : "Second button goes to"}><LinkPick value={v} set={set} pages={pages} /></Field>;
  if (typeof v === "boolean") return <label className="flex min-h-8 cursor-pointer items-center justify-between gap-3 text-[13px]">{label}<Switch size="small" checked={v} onCheckedChange={set} /></label>;
  if (k === "sort") return <Field label={label}><Pick value={v} options={[["new", "Newest first"], ["price-asc", "Cheapest first"], ["price-desc", "Most expensive first"], ["name", "By name"]]} onChange={set} /></Field>;
  if (k === "image" || k === "before" || k === "after") return <ImageField label={label} value={v} onChange={set} slug={slug} />;
  if (k === "video") return <Field label={label}><LinkInput value={v} set={set} /></Field>;
  if (k === "end") return <Field label={label}><Input type="datetime-local" value={v} onChange={(e) => set(e.target.value)} /></Field>;
  if (k === "size") return <Field label="Height"><Pick value={v} options={[["s", "Small"], ["m", "Medium"], ["l", "Large"]]} onChange={set} /></Field>;
  if (k === "icon") return (
    <Field label="Icon">
      <div role="group" aria-label="Icon" className="grid grid-cols-[repeat(auto-fill,minmax(32px,1fr))] gap-1">
        {ICON_NAMES.map((i) => <button key={i} type="button" title={i} aria-label={i} aria-pressed={v === i} onClick={() => set(i)} className={`flex h-8 items-center justify-center rounded border [&_svg]:h-4 [&_svg]:w-4 ${v === i ? "border-ui-border-interactive bg-ui-bg-highlight text-ui-fg-interactive" : "border-ui-border-base text-ui-fg-subtle hover:bg-ui-bg-base-hover"}`}><ShopIcon name={i} /></button>)}
      </div>
    </Field>
  );
  if (k === "style") return <Field label="Picture style (when there is no image)"><Pick value={v} options={[["gradient", "Gradient"], ["pattern", "Pattern"], ["solid", "Plain"]]} onChange={set} /></Field>;
  if (k === "columns") return <Field label={label}><Pick value={String(v)} options={["2", "3", "4", "5"].map((n) => [n, n])} onChange={(x) => set(Number(x))} /></Field>;
  if (typeof v === "number") return <Field label={label}><Input size="small" type="number" value={v} onChange={(e) => set(Number(e.target.value))} /></Field>;
  if (typeof v === "string") return <Field label={label}>{LONG.has(k) ? <Textarea rows={k === "headline" || k === "title" ? 1 : 3} className="min-h-8 text-[13px] [field-sizing:content]" value={v} onChange={(e) => set(e.target.value)} /> : <Input size="small" value={v} onChange={(e) => set(e.target.value)} />}</Field>;
  return Array.isArray(v) ? <Items v={v} set={set} slug={slug} pages={pages} /> : null;
}

// A list inside a section (reviews, slides, questions): one line each, opened one at a time.
function Items({ v, set, slug, pages }: { v: any[]; set: (v: any[]) => void; slug: string; pages: PageRef[] }) {
  const [open, setOpen] = useState(-1);
  const name = (it: any, i: number) => String(it.title || it.headline || it.q || it.name || it.label || it.caption || it.quote || it.value || it.text || it.product || it.date || `Item ${i + 1}`);
  return (
    <div className="flex flex-col gap-2">
      <div className="divide-y divide-ui-border-base rounded-md border border-ui-border-base">
        {v.map((it, i) => (
          <div key={i}>
            <div className="flex items-center pr-1.5">
              <button type="button" aria-expanded={open === i} onClick={() => setOpen(open === i ? -1 : i)} className="flex h-9 min-w-0 flex-1 items-center gap-2 px-2.5 text-left">
                <ChevronDownMini className={open === i ? "shrink-0 text-ui-fg-muted" : "shrink-0 -rotate-90 text-ui-fg-muted"} /><span className="truncate text-[13px]">{name(it, i)}</span>
              </button>
              {v.length > 1 && <Icon label={`Remove ${name(it, i)}`} onClick={() => { set(v.filter((_, j) => j !== i)); setOpen(-1); }}><Trash className="text-ui-fg-muted" /></Icon>}
            </div>
            {open === i && <div className="flex flex-col gap-3 px-2.5 pb-3 pt-1">{Object.entries(it).map(([ik, iv]) => <Value key={ik} slug={slug} pages={pages} k={ik} v={iv} set={(x) => set(v.map((o, j) => (j === i ? { ...o, [ik]: x } : o)))} />)}</div>}
          </div>
        ))}
      </div>
      {v.length < 8 && <Button size="small" variant="secondary" className="w-full" onClick={() => { set([...v, Object.fromEntries(Object.entries(v[0] ?? {}).map(([a, b]) => [a, a === "icon" ? "star" : typeof b === "number" ? 0 : typeof b === "boolean" ? false : a.startsWith("ctaHref") ? "/products" : ""]))]); setOpen(v.length); }}>Add another</Button>}
    </div>
  );
}

const known = (pages: PageRef[]): [string, string][] => [["/", "Home"], ["/products", "Shop"], ["/collections", "Collections"], ["/search", "Search"], ...pages.map((p) => [`/pages/${p.slug}`, p.title] as [string, string])];
// Where a link goes: a page of this site by name, or any other address.
export function LinkPick({ value, set, pages, empty }: { value: string; set: (v: string) => void; pages: PageRef[]; empty?: string }) {
  const list: [string, string][] = [...(empty ? [["", empty] as [string, string]] : []), ...known(pages)];
  const custom = !list.some(([v]) => v === value);
  return (
    <>
      <Pick label="Goes to" value={custom ? "other" : value} options={[...list, ["other", "Another address"]]} onChange={(v) => set(v === "other" ? "https://" : v)} />
      {custom && <Input size="small" aria-label="Web address" value={value} onChange={(e) => set(e.target.value)} />}
    </>
  );
}

// Menu links: one line each, opened one at a time.
export function Links({ list, set, pages }: { list: Link[]; set: (l: Link[]) => void; pages: PageRef[] }) {
  const [open, setOpen] = useState(-1);
  const edit = (i: number, patch: Partial<Link>) => set(list.map((o, j) => (j === i ? { ...o, ...patch } : o)));
  const move = (i: number, d: number) => { const n = [...list]; [n[i], n[i + d]] = [n[i + d], n[i]]; set(n); setOpen(-1); };
  const goes = (href: string) => known(pages).find(([v]) => v === href)?.[1] ?? (href.startsWith("/pages/") ? "Page deleted" : href.replace(/^(https?:\/\/|collection:)/, ""));
  return (
    <div className="flex flex-col gap-2">
      {list.length > 0 && (
        <div className="divide-y divide-ui-border-base rounded-md border border-ui-border-base">
          {list.map((l, i) => (
            <div key={i}>
              <div className="flex items-center">
                <button type="button" aria-expanded={open === i} onClick={() => setOpen(open === i ? -1 : i)} className="flex h-9 min-w-0 flex-1 items-center gap-2 px-2.5 text-left">
                  <ChevronDownMini className={open === i ? "shrink-0 text-ui-fg-muted" : "shrink-0 -rotate-90 text-ui-fg-muted"} /><span className="truncate text-[13px]">{l.label || "No text"}</span>
                  <span className="ml-auto max-w-[45%] shrink-0 truncate text-xs text-ui-fg-muted">{goes(l.href)}</span>
                </button>
                <RowMenu label={l.label} items={[["Move up", ArrowUpMini, () => move(i, -1), !i], ["Move down", ArrowDownMini, () => move(i, 1), i === list.length - 1], null, ["Delete", Trash, () => { set(list.filter((_, j) => j !== i)); setOpen(-1); }]]} />
              </div>
              {open === i && (
                <div className="flex flex-col gap-3 px-2.5 pb-3 pt-1">
                  <Field label="Text"><Input size="small" value={l.label} onChange={(e) => edit(i, { label: e.target.value })} /></Field>
                  <Field label="Goes to"><LinkPick value={l.href} set={(href) => edit(i, { href })} pages={pages} /></Field>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
      <Button size="small" variant="secondary" className="w-full" onClick={() => { set([...list, { label: "New link", href: "/products" }]); setOpen(list.length); }}>Add link</Button>
    </div>
  );
}
