"use client";
import { useState } from "react";
import { Button, Input, Label, Select, Text, Textarea } from "@medusajs/ui";
import { ArrowDownMini, ArrowUpMini, Trash } from "@medusajs/icons";

type Spec = any;
type Sec = Record<string, any> & { type: string };

const FONTS = ["sans", "serif", "mono", "display"], RADII = ["none", "sm", "md", "lg", "full"], TEMPLATES = ["minimal", "bold", "boutique"];
const ICONS = ["truck", "shield", "heart", "star", "refresh", "leaf", "gift", "clock"];
const CHOICES: Record<string, (string | number)[]> = { layout: ["centered", "split", "overlay"], style: ["gradient", "pattern", "solid"], side: ["left", "right"], columns: [2, 3, 4], icon: ICONS };
const LONG = new Set(["body", "text", "a", "quote", "subheadline", "address"]);
const LABELS: Record<string, string> = { headline: "Headline", subheadline: "Subheadline", ctaLabel: "Button text", title: "Title", subtitle: "Subtitle", body: "Text", text: "Text", columns: "Columns", limit: "How many products", collection: "Only this collection (optional)", q: "Question", a: "Answer", buttonLabel: "Button text", name: "Name", role: "Role", value: "Number", label: "Label", quote: "Quote", email: "Email", phone: "Phone", address: "Address", hours: "Opening hours", layout: "Layout", style: "Look", side: "Image side", icon: "Icon" };
const TYPES: Record<string, string> = { hero: "Hero", products: "Products", collections: "Collections", features: "Features", imagetext: "Image and text", testimonials: "Reviews", stats: "Numbers", banner: "Banner", faq: "Questions", text: "Text", newsletter: "Newsletter signup", contact: "Contact details" };
const NEW: Record<string, Sec> = {
  hero: { type: "hero", headline: "Welcome", subheadline: "", ctaLabel: "Shop now", layout: "centered", style: "gradient" },
  products: { type: "products", title: "Our products", subtitle: "", columns: 3, limit: 8, collection: "" },
  collections: { type: "collections", title: "Shop by collection", subtitle: "" },
  features: { type: "features", title: "Why us", items: [{ icon: "star", title: "Quality", text: "Made to last." }] },
  imagetext: { type: "imagetext", title: "Our story", body: "", ctaLabel: "", side: "left", style: "gradient" },
  testimonials: { type: "testimonials", title: "What customers say", items: [{ quote: "Love it.", name: "A customer", role: "" }] },
  stats: { type: "stats", items: [{ value: "10k", label: "Happy customers" }, { value: "4.9", label: "Average rating" }] },
  banner: { type: "banner", text: "Free shipping on orders over $50", ctaLabel: "" },
  faq: { type: "faq", title: "Questions", items: [{ q: "Question", a: "Answer" }] },
  text: { type: "text", title: "", body: "" },
  newsletter: { type: "newsletter", title: "Stay in the loop", text: "", buttonLabel: "Subscribe" },
  contact: { type: "contact", title: "Get in touch", text: "", email: "", phone: "", address: "", hours: "" },
};

const Field = ({ label, children }: { label: string; children: React.ReactNode }) => <div className="flex flex-col gap-1"><Label size="small">{label}</Label>{children}</div>;
const Group = ({ title, children, open }: { title: string; children: React.ReactNode; open?: boolean }) => (
  <details open={open} className="border-b border-ui-border-base"><summary className="cursor-pointer select-none px-4 py-3 text-sm font-medium">{title}</summary><div className="flex flex-col gap-3 px-4 pb-4">{children}</div></details>
);
const Pick = ({ value, options, onChange }: { value: string | number; options: (string | number)[]; onChange: (v: string) => void }) => (
  <select value={String(value)} onChange={(e) => onChange(e.target.value)} className="rounded border border-ui-border-base bg-ui-bg-field px-2 py-1.5 text-sm capitalize">{options.map((o) => <option key={o} value={String(o)}>{String(o)}</option>)}</select>
);
const Color = ({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) => (
  <label className="flex items-center justify-between gap-2 text-sm"><span>{label}</span><span className="flex items-center gap-2"><input type="color" value={value} onChange={(e) => onChange(e.target.value)} className="h-8 w-10 cursor-pointer rounded border border-ui-border-base" /><code className="text-xs text-ui-fg-muted">{value}</code></span></label>
);

function Value({ k, v, set }: { k: string; v: any; set: (v: any) => void }) {
  if (k === "type") return null;
  if (CHOICES[k]) return <Field label={LABELS[k] ?? k}><Pick value={v} options={CHOICES[k]} onChange={(x) => set(typeof CHOICES[k][0] === "number" ? Number(x) : x)} /></Field>;
  if (typeof v === "number") return <Field label={LABELS[k] ?? k}><Input type="number" value={v} onChange={(e) => set(Number(e.target.value))} /></Field>;
  if (typeof v === "string") return <Field label={LABELS[k] ?? k}>{LONG.has(k) ? <Textarea rows={3} value={v} onChange={(e) => set(e.target.value)} /> : <Input value={v} onChange={(e) => set(e.target.value)} />}</Field>;
  if (Array.isArray(v)) return (
    <div className="flex flex-col gap-2">
      {v.map((it, i) => (
        <div key={i} className="flex flex-col gap-2 rounded-md border border-ui-border-base p-3">
          {Object.entries(it).map(([ik, iv]) => <Value key={ik} k={ik} v={iv} set={(x) => set(v.map((o, j) => (j === i ? { ...o, [ik]: x } : o)))} />)}
          {v.length > 1 && <Button size="small" variant="transparent" onClick={() => set(v.filter((_, j) => j !== i))}>Remove</Button>}
        </div>
      ))}
      {v.length < 10 && <Button size="small" variant="secondary" onClick={() => set([...v, Object.fromEntries(Object.entries(v[0] ?? {}).map(([a, b]) => [a, typeof b === "number" ? 0 : ""]))])}>Add another</Button>}
    </div>
  );
  return null;
}

function Sections({ list, set }: { list: Sec[]; set: (l: Sec[]) => void }) {
  const [add, setAdd] = useState("text");
  const move = (i: number, d: number) => { const n = [...list]; [n[i], n[i + d]] = [n[i + d], n[i]]; set(n); };
  return (
    <div className="flex flex-col gap-2">
      {list.map((s, i) => (
        <details key={i} className="rounded-md border border-ui-border-base">
          <summary className="flex cursor-pointer select-none items-center gap-1 px-3 py-2 text-sm">
            <span className="flex-1 truncate">{TYPES[s.type] ?? s.type}<span className="text-ui-fg-muted"> · {String(s.headline ?? s.title ?? s.text ?? "").slice(0, 28)}</span></span>
            <button type="button" aria-label="Move up" disabled={!i} className="rounded p-1 enabled:hover:bg-ui-bg-base-hover disabled:opacity-30" onClick={(e) => { e.preventDefault(); move(i, -1); }}><ArrowUpMini /></button>
            <button type="button" aria-label="Move down" disabled={i === list.length - 1} className="rounded p-1 enabled:hover:bg-ui-bg-base-hover disabled:opacity-30" onClick={(e) => { e.preventDefault(); move(i, 1); }}><ArrowDownMini /></button>
            <button type="button" aria-label="Remove section" className="rounded p-1 hover:bg-ui-bg-base-hover" onClick={(e) => { e.preventDefault(); set(list.filter((_, j) => j !== i)); }}><Trash /></button>
          </summary>
          <div className="flex flex-col gap-3 px-3 pb-3">{Object.entries(s).map(([k, v]) => <Value key={k} k={k} v={v} set={(x) => set(list.map((o, j) => (j === i ? { ...o, [k]: x } : o)))} />)}</div>
        </details>
      ))}
      <div className="flex gap-2">
        <select value={add} onChange={(e) => setAdd(e.target.value)} className="flex-1 rounded border border-ui-border-base bg-ui-bg-field px-2 py-1.5 text-sm">{Object.entries(TYPES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
        <Button size="small" variant="secondary" onClick={() => set([...list, structuredClone(NEW[add])])}>Add section</Button>
      </div>
    </div>
  );
}

const Links = ({ list, set }: { list: { label: string; href: string }[]; set: (l: { label: string; href: string }[]) => void }) => (
  <div className="flex flex-col gap-2">
    {list.map((l, i) => (
      <div key={i} className="flex gap-2">
        <Input aria-label="Label" value={l.label} onChange={(e) => set(list.map((o, j) => (j === i ? { ...o, label: e.target.value } : o)))} />
        <Input aria-label="Address" value={l.href} onChange={(e) => set(list.map((o, j) => (j === i ? { ...o, href: e.target.value } : o)))} />
        <Button size="small" variant="transparent" onClick={() => set(list.filter((_, j) => j !== i))}><Trash /></Button>
      </div>
    ))}
    <div><Button size="small" variant="secondary" onClick={() => set([...list, { label: "", href: "/" }])}>Add link</Button></div>
  </div>
);

export default function SpecEditor({ spec, onChange, onSave, saving, dirty, page, setPage }: { spec: Spec; onChange: (s: Spec) => void; onSave: () => void; saving: boolean; dirty: boolean; page: string; setPage: (p: string) => void }) {
  const up = (patch: object) => onChange({ ...spec, ...patch });
  const th = (patch: object) => up({ theme: { ...spec.theme, ...patch } });
  const pg = spec.pages.find((p: any) => `/pages/${p.slug}` === page);
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex-1 overflow-y-auto">
        <Group title="Brand" open>
          <Field label="Store name"><Input value={spec.name} onChange={(e) => up({ name: e.target.value })} /></Field>
          <Field label="Tagline"><Input value={spec.tagline} onChange={(e) => up({ tagline: e.target.value })} /></Field>
          <Field label="Announcement bar (leave empty to hide)"><Input value={spec.announcement} onChange={(e) => up({ announcement: e.target.value })} /></Field>
        </Group>
        <Group title="Colors and style">
          <Field label="Layout style"><Pick value={spec.theme.template} options={TEMPLATES} onChange={(v) => th({ template: v })} /></Field>
          <Color label="Main color" value={spec.theme.primary} onChange={(v) => th({ primary: v })} />
          <Color label="Accent" value={spec.theme.accent} onChange={(v) => th({ accent: v })} />
          <Color label="Background" value={spec.theme.background} onChange={(v) => th({ background: v })} />
          <Color label="Text" value={spec.theme.text} onChange={(v) => th({ text: v })} />
          <Field label="Font"><Pick value={spec.theme.font} options={FONTS} onChange={(v) => th({ font: v })} /></Field>
          <Field label="Corners"><Pick value={spec.theme.radius} options={RADII} onChange={(v) => th({ radius: v })} /></Field>
        </Group>
        <Group title={pg ? `Page: ${pg.title}` : "Home page"} open>
          <Sections list={pg ? pg.sections : spec.sections} set={(l) => (pg ? up({ pages: spec.pages.map((p: any) => (p === pg ? { ...p, sections: l } : p)) }) : up({ sections: l }))} />
          <Text size="small" className="text-ui-fg-muted">Use the page picker above the preview to edit another page.</Text>
        </Group>
        <Group title="Menu links"><Links list={spec.nav} set={(l) => up({ nav: l })} /></Group>
        <Group title="Footer">
          <Field label="Footer text"><Textarea rows={2} value={spec.footer.text} onChange={(e) => up({ footer: { ...spec.footer, text: e.target.value } })} /></Field>
          {spec.footer.columns.map((c: any, i: number) => (
            <div key={i} className="flex flex-col gap-2 rounded-md border border-ui-border-base p-3">
              <Input aria-label="Column title" value={c.title} onChange={(e) => up({ footer: { ...spec.footer, columns: spec.footer.columns.map((o: any, j: number) => (j === i ? { ...o, title: e.target.value } : o)) } })} />
              <Links list={c.links} set={(l) => up({ footer: { ...spec.footer, columns: spec.footer.columns.map((o: any, j: number) => (j === i ? { ...o, links: l } : o)) } })} />
            </div>
          ))}
        </Group>
      </div>
      <div className="flex items-center justify-between gap-2 border-t border-ui-border-base p-3">
        <Text size="small" className="text-ui-fg-muted">{dirty ? "Unsaved changes" : "Up to date"}</Text>
        <Button onClick={onSave} disabled={!dirty || saving} isLoading={saving}>Save changes</Button>
      </div>
    </div>
  );
}
void Select;
