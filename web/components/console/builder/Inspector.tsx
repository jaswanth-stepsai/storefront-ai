"use client";
import { useState } from "react";
import { Button, Switch, Textarea } from "@medusajs/ui";
import type { Section, Spec } from "@/lib/spec";
import { ArrowLeft, ChevronRightMini, XMark } from "@medusajs/icons";
import { HexField } from "./ColorField";
import { Block, Row, Segmented, Tabs, cx } from "./ui";
import { LayoutPicker } from "./thumbs";
import StylePanel, { BackgroundPicture } from "./StylePanel";
import { contentOf } from "./sections";
import { Pick, Value, type Catalog } from "./fields";

export type Selection = { kind: "theme" } | { kind: "section"; id: string } | { kind: "component"; key: string; part?: string };

// What each clickable component owns: its layout choice and its style target.
export const COMPONENTS: Record<string, { name: string; layout?: string; style?: string; note: string }> = {
  announcement: { name: "Announcement bar", layout: "announcement", style: "announcement", note: "The thin bar at the very top." },
  header: { name: "Header and menu", layout: "header", style: "header", note: "Logo, menu and cart." },
  heading: { name: "Section headings", layout: "heading", style: "heading", note: "Every section title on the site." },
  button: { name: "Buttons", layout: "button", style: "button", note: "Every button on the site." },
  card: { name: "Product cards", layout: "card", style: "productCard", note: "How a single product looks in any list." },
  productList: { name: "Product grid", layout: "productList", style: "productList", note: "How products are laid out on shop pages." },
  productPage: { name: "Product page", layout: "productPage", style: "productPage", note: "The page of one product." },
  shop: { name: "Shop page", layout: "shop", style: "shop", note: "Filters and title of the shop." },
  cart: { name: "Cart page", layout: "cart", style: "cart", note: "What shoppers see before paying." },
  footer: { name: "Footer", layout: "footer", style: "footer", note: "The bottom of every page." },
  input: { name: "Form fields", style: "input", note: "Boxes shoppers type into." },
  page: { name: "Whole site", style: "page", note: "Applies everywhere." },
};
const TONES: Record<string, string> = { page: "Plain", surface: "Tint", primary: "Main", accent: "Accent", inverse: "Dark" };
const COLORS: [string, string][] = [["primary", "Main"], ["accent", "Accent"], ["background", "Page"], ["text", "Text"]];
const SCALES: Record<string, string> = { radius: "Corners", shadow: "Shadows", border: "Lines", density: "Spacing", width: "Page width", size: "Headings" };
// the picture behind one target, written into its normal (not hover or phone) style
const picture = (spec: Spec, change: (s: Spec) => void, target: string, slug: string) => (
  <BackgroundPicture slug={slug} decls={spec.styles[target]?.base ?? {}} write={(base) => change({ ...spec, styles: { ...spec.styles, [target]: { ...spec.styles[target], base } } })} />
);
const toneColor = (t: string, c: Spec["theme"]) => (t === "primary" ? c.primary : t === "accent" ? c.accent : t === "inverse" ? c.text : t === "surface" ? `color-mix(in srgb, ${c.text} 8%, ${c.background})` : c.background);
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

type Props = {
  spec: Spec; change: (s: Spec) => void; catalog: Catalog; slug: string; selection: Selection; select: (s: Selection) => void;
  section?: Section; editSection: (s: Section) => void; shuffle: (what: string) => void; applyStyle: (preset: string, layouts: boolean) => void; openContent: (where: string) => void;
};

const iconButton = "-mr-1.5 rounded p-1.5 text-ui-fg-muted hover:bg-ui-bg-base-hover hover:text-ui-fg-base";
export const Title = ({ name, note, close, back }: { name: string; note?: string; close?: () => void; back?: () => void }) => (
  <header className="flex min-h-12 items-center gap-2 border-b border-ui-border-base px-4 py-2">
    {back && <button type="button" aria-label="Back" title="Back" onClick={back} className="-ml-1.5 rounded p-1.5 text-ui-fg-muted hover:bg-ui-bg-base-hover"><ArrowLeft /></button>}
    <div className="min-w-0 flex-1"><h2 className="truncate text-sm font-medium">{name}</h2>{note && <p className="truncate text-xs text-ui-fg-muted" title={note}>{note}</p>}</div>
    {close && <button type="button" aria-label="Close" title="Back to site design" onClick={close} className={iconButton}><XMark /></button>}
  </header>
);
const Dots = ({ t }: { t: Record<string, string> }) => <span className="flex shrink-0 -space-x-1">{[t.primary, t.accent, t.background].map((c, i) => <span key={i} className="h-5 w-5 rounded-full border border-ui-border-base" style={{ background: c }} />)}</span>;

export default function Inspector(props: Props) {
  const [room, setRoom] = useState<"" | "styles" | "parts">("");
  const { spec, selection, section } = props;
  if (selection.kind === "section" && section) return <SectionPanel key={section.id} {...props} section={section} />;
  if (selection.kind === "component") return <ComponentPanel key={selection.key} {...props} name={selection.key} part={selection.part} />;
  if (room === "styles") return <StylesRoom {...props} back={() => setRoom("")} />;
  if (room === "parts") return (
    <>
      <Title name="Parts of your site" back={() => setRoom("")} />
      <div className="p-2">
        {Object.entries(COMPONENTS).map(([key, c]) => <button key={key} type="button" onClick={() => props.select({ kind: "component", key })} className="flex h-9 w-full items-center justify-between rounded-md px-2 text-left text-[13px] hover:bg-ui-bg-base-hover">{c.name}<ChevronRightMini className="text-ui-fg-muted" /></button>)}
      </div>
    </>
  );
  const theme = (patch: object) => props.change({ ...spec, theme: { ...spec.theme, ...patch } });
  const preset = props.catalog.presets.find((p) => p.id === spec.theme.preset);
  const fonts = props.catalog.fonts.map((f) => [f, cap(f)] as [string, string]);
  return (
    <>
      <Title name="Site design" note="Applies to every page" />
      <Block title="Style" fixed>
        <button type="button" onClick={() => setRoom("styles")} className="flex h-12 items-center gap-3 rounded-md border border-ui-border-base px-3 text-left hover:bg-ui-bg-base-hover">
          <Dots t={spec.theme as any} /><span className="flex-1 truncate text-[13px] font-medium">{preset?.label ?? "Custom"}</span><span className="text-xs text-ui-fg-interactive">Change</span>
        </button>
      </Block>
      <Block title="Colors" fixed>
        {COLORS.map(([k, l]) => <Row key={k} label={l}><HexField label={`${l} color`} value={(spec.theme as any)[k]} onChange={(v) => theme({ [k]: v })} /></Row>)}
      </Block>
      <Block title="Fonts" fixed>
        <Row label="Headings"><Pick label="Heading font" value={spec.theme.headingFont} options={fonts} onChange={(headingFont) => theme({ headingFont })} /></Row>
        <Row label="Text"><Pick label="Text font" value={spec.theme.bodyFont} options={fonts} onChange={(bodyFont) => theme({ bodyFont })} /></Row>
      </Block>
      <Block title="Shape and spacing" open={false}>
        {Object.entries(props.catalog.scales).map(([k, list]) => <Row key={k} label={SCALES[k] ?? k}><Pick label={SCALES[k] ?? k} value={(spec.theme as any)[k]} options={list.map((v) => [v, cap(v === "md" ? "medium" : v === "sm" ? "small" : v === "lg" ? "large" : v)])} onChange={(v) => theme({ [k]: v })} /></Row>)}
      </Block>
      <Block title="Background picture" open={false} summary={spec.styles.page?.base?.["background-image"] ? "On" : undefined}>{picture(spec, props.change, "page", props.slug)}</Block>
      <button type="button" onClick={() => setRoom("parts")} className="flex h-11 w-full items-center justify-between border-b border-ui-border-base px-4 text-left text-[13px] font-medium hover:bg-ui-bg-base-hover">Buttons, cards and other parts<ChevronRightMini className="text-ui-fg-muted" /></button>
    </>
  );
}

function StylesRoom({ spec, catalog, applyStyle, shuffle, back }: Props & { back: () => void }) {
  const [withLayouts, setWithLayouts] = useState(false);
  return (
    <>
      <Title name="Choose a style" note="Changes colors, fonts and shape" back={back} />
      <label className="flex h-11 cursor-pointer items-center justify-between border-b border-ui-border-base px-4 text-[13px]">Also change layouts<Switch size="small" checked={withLayouts} onCheckedChange={setWithLayouts} /></label>
      <div className="flex flex-col gap-1 p-2">
        {catalog.presets.map((p) => {
          const on = spec.theme.preset === p.id;
          return (
            <button key={p.id} type="button" aria-pressed={on} onClick={() => applyStyle(p.id, withLayouts)} className={cx("flex h-12 items-center gap-3 rounded-md px-2 text-left", on ? "bg-ui-bg-highlight" : "hover:bg-ui-bg-base-hover")}>
              <span className="flex h-8 w-12 shrink-0 items-center justify-center rounded border border-ui-border-base text-sm font-semibold" style={{ background: p.theme.background, color: p.theme.text }}>Aa</span>
              <span className={cx("flex-1 truncate text-[13px]", on && "font-medium")}>{p.label}</span><Dots t={p.theme} />
            </button>
          );
        })}
      </div>
      <div className="p-4 pt-2"><Button type="button" variant="secondary" size="small" className="w-full" onClick={() => shuffle("all")}>Surprise me with new layouts</Button></div>
    </>
  );
}

function SectionPanel({ spec, change, catalog, slug, section, editSection, shuffle, select }: Props & { section: Section }) {
  const [tab, setTab] = useState("content");
  const [target, setTarget] = useState(`section:${section.id}`);
  const info = catalog.sections[section.type];
  const edit = (patch: object) => editSection({ ...section, ...patch } as Section);
  return (
    <>
      <Title name={info?.label ?? section.type} close={() => select({ kind: "theme" })} />
      <Tabs label="What to change" value={tab} options={[["content", "Content"], ["layout", "Layout"], ["style", "Style"]]} onChange={setTab} />
      {tab === "content" && (
        <div className="flex flex-col gap-3 p-4">{contentOf(section).map(([k, v]) => <Value key={k} slug={slug} pages={spec.pages} k={k} v={v} set={(x) => edit({ [k]: x })} />)}</div>
      )}
      {tab === "layout" && info && (
        <>
          <Block title="Choose a layout" fixed action={<button type="button" className="text-xs text-ui-fg-interactive" onClick={() => shuffle(section.id)}>Surprise me</button>}>
            <LayoutPicker kind={section.type} value={section.variant} variants={info.variants} onChange={(variant) => edit({ variant })} />
          </Block>
          <Block title="Visibility and movement" open={!!(section.show || section.anim)}>
            <Row label="Show on"><Segmented label="Show on" value={section.show ?? ""} options={[["", "All"], ["desktop", "Computer"], ["mobile", "Phone"]]} onChange={(show) => edit({ show: show || undefined })} /></Row>
            <Row label="Appears"><Segmented label="Appears" value={section.anim ?? ""} options={[["", "Still"], ["fade", "Fade"], ["up", "Rise"], ["zoom", "Zoom"]]} onChange={(anim) => edit({ anim: anim || undefined })} /></Row>
          </Block>
          {section.type === "products" && <Block title="Product cards in this section" open={false}><Pick label="Product cards" value={section.card || ""} options={[["", "Same as the whole site"], ...catalog.layouts.card.variants]} onChange={(card) => edit({ card })} /></Block>}
        </>
      )}
      {tab === "style" && <StylePanel slug={slug} spec={spec} change={change} target={target} onTarget={setTarget} parts={[["title", "Heading"], ["text", "Text"], ["media", "Picture"]]}
        first={<Row label="Theme"><div className="flex gap-2">{catalog.tones.map((t) => <button key={t} type="button" title={TONES[t] ?? t} aria-label={`Theme: ${TONES[t] ?? t}`} aria-pressed={section.tone === t} onClick={() => edit({ tone: t })} className={cx("h-7 flex-1 rounded border border-ui-border-base", section.tone === t && "ring-2 ring-ui-border-interactive ring-offset-1")} style={{ background: toneColor(t, spec.theme) }} />)}</div></Row>} />}
    </>
  );
}

function ComponentPanel({ spec, change, slug, catalog, select, openContent, name, part }: Props & { name: string; part?: string }) {
  const c = COMPONENTS[name];
  const layout = c.layout ? catalog.layouts[c.layout] : undefined;
  const [tab, setTab] = useState(layout ? (part ? "style" : "layout") : "style");
  const parts = c.style ? catalog.targets[c.style]?.parts ?? [] : [];
  const [target, setTarget] = useState(part && parts.some((p) => p[0] === part) ? `${c.style}.${part}` : c.style ?? "page");
  const content = name === "header" ? ["menu", "Edit logo and menu"] : name === "footer" ? ["footer", "Edit footer links and text"] : null;
  return (
    <>
      <Title name={c.name} note={c.note} close={() => select({ kind: "theme" })} />
      {name === "announcement" && <div className="border-b border-ui-border-base p-4"><Textarea rows={2} aria-label="Announcement text" placeholder="Leave empty to hide the bar" value={spec.announcement} onChange={(e) => change({ ...spec, announcement: e.target.value })} /></div>}
      {content && <div className="border-b border-ui-border-base p-4"><Button type="button" size="small" variant="secondary" className="w-full" onClick={() => openContent(content[0])}>{content[1]}</Button></div>}
      {layout && c.style && <Tabs label="What to change" value={tab} options={[["layout", "Layout"], ["style", "Style"]]} onChange={setTab} />}
      {tab === "layout" && layout && <Block title="Choose a layout" fixed><LayoutPicker kind={c.layout!} value={spec.layout[c.layout!]} variants={layout.variants} onChange={(v) => change({ ...spec, layout: { ...spec.layout, [c.layout!]: v } })} /></Block>}
      {tab === "style" && c.style && <StylePanel slug={slug} spec={spec} change={change} target={target} parts={parts} onTarget={setTarget} />}
    </>
  );
}
