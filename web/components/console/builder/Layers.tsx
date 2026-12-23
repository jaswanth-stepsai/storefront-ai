"use client";
import { useState } from "react";
import { Button } from "@medusajs/ui";
import {
  ArrowDownMini, ArrowsPointingOut, ArrowRightMini, ArrowUpMini, BellAlert, BookOpen, BuildingStorefront, ChatBubble, Clock, CurrencyDollar, Gift, ListBullet, ListCheckbox, Newspaper, Swatch, Users, Component, Envelope, Eye, EyeSlash, Folder, GridLayout, Hashtag, Images, LayoutBottom, LayoutLeft, LayoutTop, MapPin,
  MediaPlay, Minus, Photo, Plus, QuestionMarkCircle, Sparkles, SquareTwoStack, Star, Stopwatch, Tag, Text, Trash, UserGroup, Phone,
} from "@medusajs/icons";
import type { Section } from "@/lib/spec";
import { RowMenu, cx, rowClass, type Glyph } from "./ui";
import { Thumb, thumbsFor } from "./thumbs";
import { COMPONENTS, type Selection } from "./Inspector";
import { AskAi, type Write } from "./Ai";
import { make, move, newId, summary } from "./sections";
import type { Catalog } from "./fields";

// Which fixed parts a page is made of, when it is not built from sections.
const FIXED: Record<string, string[]> = { "/products": ["shop", "productList", "card"], "/collections": ["heading"], "/p": ["productPage", "button", "input"], "/cart": ["cart", "button"], "/account": ["button", "input"] };

export const ICON: Record<string, Glyph> = {
  announcement: BellAlert, header: LayoutTop, footer: LayoutBottom, hero: Photo, slideshow: Images, products: GridLayout, featured: Tag, collections: Folder, features: Sparkles, testimonials: Star, stats: Hashtag, gallery: Images,
  logos: UserGroup, imagetext: LayoutLeft, banner: ChatBubble, newsletter: Envelope, faq: QuestionMarkCircle, text: Text, contact: Phone, video: MediaPlay, map: MapPin, countdown: Stopwatch, divider: Minus,
  steps: ListCheckbox, timeline: Clock, team: Users, pricing: CurrencyDollar, table: ListBullet, tabs: BookOpen, beforeafter: ArrowsPointingOut, ticker: ArrowRightMini, quote: Newspaper, lookbook: Swatch, promos: Gift, locations: BuildingStorefront,
};

// section types that share layouts would otherwise all look alike in the picker
const PICTURE: Record<string, string> = { collections: "bento", features: "grid", testimonials: "cards", stats: "numbered", gallery: "masonry", logos: "marquee", steps: "numbered", team: "center", promos: "two", locations: "bordered" };

// What can be done with one section, wherever sections are listed. `after` gets the section to open next, if any.
export function sectionMenu(list: Section[], i: number, set: (l: Section[]) => void, home: boolean, after: (id?: string) => void): React.ComponentProps<typeof RowMenu>["items"] {
  const s = list[i];
  return [
    ["Move up", ArrowUpMini, () => set(move(list, i, i - 1)), !i],
    ["Move down", ArrowDownMini, () => set(move(list, i, i + 1)), i === list.length - 1],
    [s.hidden ? "Show" : "Hide", s.hidden ? Eye : EyeSlash, () => set(list.map((o) => (o === s ? { ...s, hidden: !s.hidden } : o)))],
    ["Duplicate", SquareTwoStack, () => { const copy = { ...structuredClone(s), id: newId() }; set([...list.slice(0, i + 1), copy, ...list.slice(i + 1)]); after(copy.id); }],
    null,
    ["Delete", Trash, () => { set(list.filter((o) => o !== s)); after(); }, home && list.length === 1],
  ];
}

export function AddSection({ catalog, onAdd, onClose, write }: { catalog: Catalog; onAdd: (s: Section) => void; onClose: () => void; write: Write }) {
  return (
    <div role="dialog" aria-modal="true" aria-label="Add a section" className="fixed inset-0 z-50 flex items-center justify-center bg-ui-bg-overlay p-6" onClick={onClose} onKeyDown={(e) => { if (e.key === "Escape") onClose(); }}>
      <div className="max-h-full w-full max-w-2xl overflow-y-auto rounded-lg bg-ui-bg-base p-5 shadow-elevation-modal" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between"><h2 className="font-medium">What do you want to add?</h2><Button size="small" variant="secondary" autoFocus onClick={onClose}>Close</Button></div>
        <div className="mb-4"><AskAi label="Describe a section" placeholder="Describe it and AI writes it, such as: how our candles are made, in 4 steps" button="Write it with AI" send={async (request) => { const ok = await write({ request }); onClose(); return ok; }} /></div>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
          {Object.entries(catalog.sections).map(([type, c]) => (
            <button key={type} type="button" onClick={() => onAdd(make(catalog, type))} className="rounded-md border border-ui-border-base p-3 text-left hover:border-ui-border-interactive hover:bg-ui-bg-base-hover">
              <Thumb className="mb-2 text-ui-fg-subtle" art={thumbsFor(type)[PICTURE[type] ?? c.variants[0][0]]} />
              <span className="block text-sm font-medium">{c.label}</span>
              <span className="block text-xs text-ui-fg-muted">{catalog.starts[type]?.about}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function Layers({ catalog, page, sections, set, selection, select, write }: {
  write: Write;
  catalog: Catalog; page: string; sections: Section[] | null; set: (l: Section[]) => void; selection: Selection; select: (s: Selection) => void;
}) {
  const [adding, setAdding] = useState(false);
  const home = page === "";
  const fixedRow = (key: string) => {
    const on = selection.kind === "component" && selection.key === key;
    const Mark = ICON[key] ?? Component;
    return <button key={key} type="button" aria-pressed={on} onClick={() => select({ kind: "component", key })} className={cx(rowClass, on ? "bg-ui-bg-highlight font-medium text-ui-fg-interactive" : "hover:bg-ui-bg-base-hover")}><Mark className={cx("shrink-0", !on && "text-ui-fg-muted")} />{COMPONENTS[key].name}</button>;
  };
  const selected = selection.kind === "section" ? selection.id : undefined;
  const [over, setOver] = useState(-1);
  return (
    <div className="flex flex-col p-2">
      {fixedRow("announcement")}
      {fixedRow("header")}
      <h3 className="px-2 pb-1 pt-4 text-xs text-ui-fg-muted">{sections ? "Sections" : "On this page"}</h3>
      {sections ? (
        <>
          {sections.map((s, i) => {
            const on = selected === s.id;
            const Mark = ICON[s.type] ?? Component;
            return (
              <div key={s.id} draggable onDragStart={(e) => e.dataTransfer.setData("text/plain", String(i))} onDragOver={(e) => { e.preventDefault(); setOver(i); }} onDragEnd={() => setOver(-1)}
                onDrop={(e) => { setOver(-1); const from = Number(e.dataTransfer.getData("text/plain")); if (sections[from] && from !== i) set(move(sections, from, i)); }}
                className={cx("group flex items-center rounded-md", on ? "bg-ui-bg-highlight" : "hover:bg-ui-bg-base-hover", over === i && "ring-2 ring-ui-border-interactive")}>
                <button type="button" aria-pressed={on} title="Drag to move" onClick={() => select({ kind: "section", id: s.id })} className={cx(rowClass, s.hidden && "opacity-50", on && "text-ui-fg-interactive")}>
                  <Mark className={cx("shrink-0", !on && "text-ui-fg-muted")} />
                  <span className={cx("shrink-0", on && "font-medium")}>{catalog.sections[s.type]?.label ?? s.type}</span>
                  <span className="truncate text-xs text-ui-fg-muted">{summary(s)}</span>
                </button>
                {s.hidden && <EyeSlash aria-label="Hidden" className="mr-1 shrink-0 text-ui-fg-muted" />}
                <RowMenu quiet={!on} label={catalog.sections[s.type]?.label ?? s.type} items={sectionMenu(sections, i, set, home, (id) => select(id ? { kind: "section", id } : { kind: "theme" }))} />
              </div>
            );
          })}
          <button type="button" onClick={() => setAdding(true)} className={cx(rowClass, "font-medium text-ui-fg-interactive hover:bg-ui-bg-base-hover")}><Plus className="shrink-0" />Add section</button>
        </>
      ) : (FIXED[page] ?? []).map(fixedRow)}
      <div className="mt-4">{fixedRow("footer")}</div>
      {adding && sections && <AddSection catalog={catalog} write={write} onClose={() => setAdding(false)} onAdd={(s) => {
        const at = sections.findIndex((x) => x.id === selected);
        set(at < 0 ? [...sections, s] : [...sections.slice(0, at + 1), s, ...sections.slice(at + 1)]);
        setAdding(false); select({ kind: "section", id: s.id });
      }} />}
    </div>
  );
}
