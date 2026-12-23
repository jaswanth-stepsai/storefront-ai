"use client";
import { useState, type ReactNode } from "react";
import { Button, Textarea } from "@medusajs/ui";
import type { Decls, Spec, Style } from "@/lib/spec";
import { Block, Hint, Row, Segmented } from "./ui";
import ColorField from "./ColorField";
import { ImageField, Pick } from "./fields";

type Choices = [string, string][];
const SPACE: Choices = [["0", "0"], ["8px", "S"], ["16px", "M"], ["32px", "L"], ["64px", "XL"]];
// [name, css property, choices]; no choices means a color
const GROUPS: [string, boolean, [string, string, Choices?][]][] = [
  ["Color and picture", true, [["Fill", "background"], ["Text", "color"]]],
  ["Border, corners, shadow", false, [
    ["Border", "border-width", [["0", "None"], ["1px", "Thin"], ["3px", "Medium"], ["6px", "Thick"]]],
    ["Line", "border-style", [["solid", "Solid"], ["dashed", "Dash"], ["dotted", "Dots"], ["double", "Double"]]],
    ["Line color", "border-color"],
    ["Corners", "border-radius", [["0", "Square"], ["8px", "Soft"], ["20px", "Round"], ["999px", "Pill"]]],
    ["Shadow", "box-shadow", [["none", "None"], ["0 6px 18px rgba(0,0,0,.14)", "Soft"], ["0 22px 45px -15px rgba(0,0,0,.45)", "Deep"], ["6px 6px 0 var(--text)", "Block"]]],
  ]],
  ["Text", false, [
    ["Font", "font-family", [["var(--font)", "Body"], ["var(--font-head)", "Heading"], ["Georgia, serif", "Serif"], ["ui-monospace, monospace", "Mono"]]],
    ["Size", "font-size", [["13px", "XS"], ["16px", "S"], ["20px", "M"], ["32px", "L"], ["56px", "XL"]]],
    ["Weight", "font-weight", [["300", "Light"], ["400", "Normal"], ["600", "Bold"], ["800", "Heavy"]]],
    ["Capitals", "text-transform", [["none", "Aa"], ["uppercase", "AA"], ["capitalize", "Ab"]]],
    ["Spacing", "letter-spacing", [["-.03em", "Tight"], ["0", "Normal"], [".1em", "Wide"]]],
    ["Align", "text-align", [["left", "Left"], ["center", "Center"], ["right", "Right"]]],
  ]],
  ["Space and size", false, [
    ["Inside", "padding", SPACE], ["Outside", "margin", SPACE], ["Gap", "gap", SPACE],
    ["Width", "max-width", [["360px", "S"], ["640px", "M"], ["960px", "L"], ["none", "Full"]]],
    ["Height", "min-height", [["0", "Auto"], ["320px", "M"], ["560px", "L"], ["90vh", "Screen"]]],
    ["Picture", "aspect-ratio", [["1", "Square"], ["4/5", "Tall"], ["3/2", "Wide"], ["16/9", "Cinema"]]],
  ]],
  ["Effects", false, [
    ["See-through", "opacity", [["1", "No"], [".8", "A bit"], [".5", "Half"]]],
    ["Movement", "transform", [["translateY(-4px)", "Lift"], ["scale(1.04)", "Grow"], ["rotate(-2deg)", "Tilt"]]],
    ["Picture tone", "filter", [["grayscale(1)", "B&W"], ["brightness(1.12)", "Light"], ["saturate(1.5)", "Rich"]]],
    ["Smoothness", "transition", [["all .2s", "Quick"], ["all .5s", "Slow"]]],
  ]],
];
const PICTURE = ["background-image", "background-size", "background-position", "background-repeat", "background-attachment"];
const KNOWN = new Set([...PICTURE, ...GROUPS.flatMap(([, , list]) => list.map(([, prop]) => prop))]);
const toText = (d: Decls) => Object.entries(d).filter(([k]) => !KNOWN.has(k)).map(([k, v]) => `${k}: ${v};`).join("\n");
const fromText = (t: string): Decls => Object.fromEntries(t.split(/[;\n]/).flatMap((line) => { const i = line.indexOf(":"); return i > 0 && line.slice(i + 1).trim() ? [[line.slice(0, i).trim().toLowerCase(), line.slice(i + 1).trim()]] : []; }));

const SHADES: [string, string, string][] = [["none", "None", ""], ["dark", "Dark", "rgba(0,0,0,.5)"], ["darker", "Darker", "rgba(0,0,0,.72)"], ["light", "Light", "rgba(255,255,255,.78)"]];
// A picture behind anything: which one, how it fills the space, and a shade that keeps the text readable.
export function BackgroundPicture({ decls, write, slug }: { decls: Decls; write: (d: Decls) => void; slug: string }) {
  const image = decls["background-image"] ?? "";
  const src = image.match(/url\("([^"]+)"\)/)?.[1] ?? "";
  const shade = SHADES.find(([, , c]) => c && image.includes(c))?.[0] ?? "none";
  const build = (url: string, s: string) => { const c = SHADES.find(([k]) => k === s)![2]; return `${c ? `linear-gradient(${c}, ${c}), ` : ""}url("${url}")`; };
  const without = (keys: string[]) => Object.fromEntries(Object.entries(decls).filter(([k]) => !keys.includes(k)));
  const set = (k: string, v: string) => write({ ...decls, [k]: v });
  return (
    <>
      <ImageField label="Picture" slug={slug} value={src} onChange={(url) => write(url
        ? { "background-size": "cover", "background-position": "center", "background-repeat": "no-repeat", ...without(["background"]), "background-image": build(url, src ? shade : "dark") }
        : without(PICTURE))} />
      {src && (
        <>
          <Row label="Shade"><Segmented label="Shade" value={shade} options={SHADES.map(([k, l]) => [k, l])} onChange={(s) => set("background-image", build(src, s))} /></Row>
          <Row label="Size"><Segmented label="Size" value={decls["background-size"] ?? ""} options={[["cover", "Fill"], ["contain", "Whole"], ["240px", "Tile"]]} onChange={(v) => write({ ...decls, "background-size": v, "background-repeat": v === "240px" ? "repeat" : "no-repeat" })} /></Row>
          <Row label="Focus"><Pick label="Focus" value={decls["background-position"] ?? "center"} options={[["center", "Middle"], ["top", "Top"], ["bottom", "Bottom"], ["left", "Left"], ["right", "Right"]]} onChange={(v) => set("background-position", v)} /></Row>
          <Row label="Scrolling"><Segmented label="Scrolling" value={decls["background-attachment"] ?? "scroll"} options={[["scroll", "Moves"], ["fixed", "Stays still"]]} onChange={(v) => set("background-attachment", v)} /></Row>
        </>
      )}
    </>
  );
}

// Fine styling of one component, one of its parts, or one section.
export default function StylePanel({ spec, change, slug, target, parts, onTarget, first }: {
  first?: ReactNode; slug: string; spec: Spec; change: (s: Spec) => void; target: string; parts: [string, string][]; onTarget: (t: string) => void;
}) {
  const [state, setState] = useState<keyof Style>("base");
  const [draft, setDraft] = useState<{ key: string; text: string } | null>(null);
  const [root, part = ""] = target.split(".");
  const style = spec.styles[target] ?? {};
  const decls = style[state] ?? {};
  const write = (next: Decls) => {
    const styles = { ...spec.styles, [target]: { ...style, [state]: next } };
    if (!Object.values(styles[target]).some((d) => Object.keys(d).length)) delete styles[target];
    change({ ...spec, styles });
  };
  const set = (prop: string, value: string) => {
    const next = { ...decls };
    if (value) next[prop] = value; else delete next[prop];
    if (prop === "background" && value) for (const k of PICTURE) delete next[k]; // a color replaces the picture
    if (prop === "border-width" && value && !next["border-style"]) next["border-style"] = "solid";
    write(next);
  };
  const key = `${target} ${state}`;
  return (
    <>
      <div className="grid grid-cols-2 gap-2 border-b border-ui-border-base px-4 py-3">
        <Pick label="Which part" value={part} options={[["", "Everything"], ...parts]} onChange={(p) => onTarget(p ? `${root}.${p}` : root)} />
        <Pick label="When" value={state} options={[["base", "Always"], ["hover", "On mouse over"], ["mobile", "On phones only"]]} onChange={(v) => setState(v as keyof Style)} />
      </div>
      {GROUPS.map(([title, open, list]) => {
        const count = list.filter(([, prop]) => decls[prop]).length;
        return (
          <Block key={`${key} ${title}`} title={title} open={open || count > 0} fixed={open} summary={count ? `${count} set` : undefined}>
            {open && !part && state === "base" && first}
            {list.map(([label, prop, choices]) => (
              <Row key={prop} label={label}>
                {!choices ? <ColorField label={label} value={decls[prop] ?? ""} theme={spec.theme} blend={prop === "background"} onChange={(v) => set(prop, v)} />
                  : choices.length <= 4 ? <Segmented label={label} value={decls[prop] ?? ""} options={choices} onChange={(v) => set(prop, decls[prop] === v ? "" : v)} />
                  : <Pick label={label} value={decls[prop] ?? ""} options={[["", "Default"], ...choices]} onChange={(v) => set(prop, v)} />}
              </Row>
            ))}
            {open && <BackgroundPicture decls={decls} write={write} slug={slug} />}
          </Block>
        );
      })}
      <Block title="Your own CSS" open={false}>
        <Textarea rows={6} aria-label="Your own CSS" placeholder={"backdrop-filter: blur(8px);"} value={draft?.key === key ? draft.text : toText(decls)}
          onChange={(e) => { setDraft({ key, text: e.target.value }); write({ ...Object.fromEntries(Object.entries(decls).filter(([k]) => KNOWN.has(k))), ...fromText(e.target.value) }); }}
          onBlur={() => setDraft(null)} />
        <Hint>One per line. Theme values: var(--primary), var(--accent), var(--text), var(--radius), var(--shadow).</Hint>
      </Block>
      {spec.styles[target] && <div className="p-4"><Button type="button" size="small" variant="secondary" className="w-full" onClick={() => { const styles = { ...spec.styles }; delete styles[target]; setDraft(null); change({ ...spec, styles }); }}>Reset this style</Button></div>}
    </>
  );
}
