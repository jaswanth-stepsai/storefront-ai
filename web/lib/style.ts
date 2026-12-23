// Turns a design's tokens and micro styles into CSS, and keeps text readable while doing it.
import type { Decls, Spec, Theme } from "./spec";

export type RGB = [number, number, number];
export function rgb(hex: string): RGB {
  const h = hex.length === 4 ? [...hex.slice(1)].map((c) => c + c).join("") : hex.slice(1, 7);
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
const lum = (c: RGB) => {
  const [r, g, b] = c.map((v) => { const x = v / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const contrast = (a: RGB, b: RGB) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
// The text colour that reads best over every one of the backgrounds.
export function readableOn(backgrounds: RGB[]): string {
  const worst = (hex: string) => Math.min(...backgrounds.map((b) => contrast(rgb(hex), b)));
  const soft = ["#ffffff", "#111111"].sort((a, b) => worst(b) - worst(a))[0];
  return worst(soft) >= 4.5 ? soft : worst("#000000") > worst(soft) ? "#000000" : soft;
}

export function palette(t: Theme) {
  const bg = t.background;
  const text = contrast(rgb(t.text), rgb(bg)) >= 4.5 ? t.text : readableOn([rgb(bg)]);
  const visible = (c: string) => (contrast(rgb(c), rgb(bg)) >= 1.6 ? c : text); // a button must not vanish into the page
  const primary = visible(t.primary), accent = visible(t.accent);
  // a tint the text cannot be read on is ignored
  const surface = t.surface && contrast(rgb(text), rgb(t.surface)) >= 4.5 ? t.surface : "";
  return { bg, text, primary, accent, surface, onPrimary: readableOn([rgb(primary)]), onAccent: readableOn([rgb(accent)]) };
}

const SYSTEM: Record<string, string> = {
  system: "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
  serif: "'Iowan Old Style', Palatino, Georgia, serif",
  mono: "ui-monospace, 'SF Mono', Menlo, Consolas, monospace",
};
const family = (f: string) => SYSTEM[f] ?? `'${f}', ${SYSTEM.system}`;
export function fontHref(t: Theme): string | null {
  const names = [...new Set([t.headingFont, t.bodyFont])].filter((f) => f && !SYSTEM[f]);
  const one = (n: string) => `family=${n.replace(/ /g, "+")}${":wght@300;400;500;600;700;800"}`;
  return names.length ? `https://fonts.googleapis.com/css2?${names.map(one).join("&")}&display=swap` : null;
}

const RADIUS: Record<string, [string, string]> = { none: ["0px", "0px"], sm: ["4px", "6px"], md: ["10px", "14px"], lg: ["16px", "24px"], full: ["999px", "32px"] };
const SHADOW: Record<string, string> = {
  none: "0 0 #0000", soft: "0 8px 24px -16px rgba(0,0,0,.3)", medium: "0 14px 36px -18px rgba(0,0,0,.45)",
  hard: "5px 5px 0 var(--text)", float: "0 30px 60px -28px rgba(0,0,0,.55)",
};
const BORDER: Record<string, string> = { none: "0px", thin: "1px", medium: "2px", thick: "3px" };
const DENSITY: Record<string, number> = { compact: 0.72, normal: 1, airy: 1.35 };
const WIDTH: Record<string, string> = { narrow: "980px", normal: "1200px", wide: "1440px", full: "100%" };
const WEIGHT: Record<string, string> = { light: "300", normal: "500", bold: "700", heavy: "800" };
const LETTERS: Record<string, string> = { tight: "-.04em", normal: "-.015em", wide: ".06em" };
const PICTURES: Record<string, string> = { natural: "none", mono: "grayscale(1) contrast(1.05)", warm: "sepia(.25) saturate(1.15)", vivid: "saturate(1.4) contrast(1.05)", soft: "saturate(.8) brightness(1.05)", faded: "contrast(.86) saturate(.75) brightness(1.06)" };
const SIZE: Record<string, number> = { small: 0.82, normal: 1, large: 1.22, huge: 1.5 };

// Global variables every component and micro style can use.
export function tokens(t: Theme): Record<string, string> {
  const p = palette(t);
  const [r, rc] = RADIUS[t.radius] ?? RADIUS.md;
  return {
    "--c-bg": p.bg, "--c-text": p.text, "--c-primary": p.primary, "--c-on-primary": p.onPrimary, "--c-accent": p.accent, "--c-on-accent": p.onAccent,
    "--bg": p.bg, "--text": p.text, "--primary": p.primary, "--on-primary": p.onPrimary, "--accent": p.accent, "--on-accent": p.onAccent,
    "--font": family(t.bodyFont), "--font-head": family(t.headingFont), "--radius": r, "--radius-card": rc,
    "--shadow": SHADOW[t.shadow] ?? SHADOW.soft, "--bw": BORDER[t.border] ?? "1px", "--space": String(DENSITY[t.density] ?? 1),
    "--container": WIDTH[t.width] ?? WIDTH.normal, "--hs": String(SIZE[t.size] ?? 1),
    "--hw": WEIGHT[t.weight] ?? "700", "--hl": LETTERS[t.letters] ?? LETTERS.normal, "--hc": t.capitals === "all" ? "uppercase" : "none", "--pic": PICTURES[t.pictures] ?? "none",
    ...(p.surface && { "--c-surface": p.surface }),
  };
}

const ROOT: Record<string, string> = {
  page: "", header: " .hd", announcement: " .an", shop: " .shop", cart: " .cart-page", footer: " .ft", button: " .sf-btn", heading: " .sh", productCard: " .pc", productList: " .pl", productPage: " .pdp", input: " :is(input, select, textarea)",
};
export function selector(target: string): string | null {
  const [head, part] = target.split(".");
  const root = head.startsWith("section:") ? ` #s-${head.slice(8)}` : ROOT[head];
  return root == null ? null : `.sf${root}${part ? ` [data-p="${part}"]` : ""}`;
}

// Colours named in a CSS value, with token references looked up.
function colorsIn(value: string, vars: Record<string, string>): RGB[] {
  const v = value.replace(/var\(\s*(--[a-z-]+)\s*(?:,[^()]*)?\)/g, (m, n) => vars[n] ?? m).replace(/\bwhite\b/g, "#ffffff").replace(/\bblack\b/g, "#000000");
  return [...v.matchAll(/#(?:[0-9a-f]{6}|[0-9a-f]{3})\b/gi)].map((m) => rgb(m[0]));
}
// A tinted section re-points --primary, --accent, --bg and --text at its own contrast colours.
// A colour someone picks must mean the site's colour wherever it is used, so point it at the fixed --c-* twin.
const PICKED = new Set(["background", "background-image", "background-color", "color", "border-color"]);
const fixed = (d: Decls): Decls => Object.fromEntries(Object.entries(d).map(([k, v]) => [k, PICKED.has(k) ? v.replace(/var\(\s*--(primary|accent|text|bg|on-primary|on-accent)\b/g, "var(--c-$1") : v]));
// A rule that sets a background also gets text and buttons that can be seen on it.
function paired(d: Decls, vars: Record<string, string>): Decls {
  // on a picture, the shade over it decides the text colour
  if (d["background-image"]?.includes("url(")) return { ...d, ...onPicture(d) };
  const bg = d.background ?? d["background-image"] ?? d["background-color"];
  const stops = bg ? colorsIn(bg, vars) : [];
  if (!stops.length) return d;
  const own = d.color ? colorsIn(d.color, vars)[0] : undefined;
  if (d.color && !own) return d;
  const color = own && stops.every((s) => contrast(own, s) >= 4.5) ? hex(own) : readableOn(stops);
  const theirs = vars["--primary"] ? rgb(vars["--primary"]) : null;
  const seen = theirs && stops.every((s) => contrast(theirs, s) >= 3);
  const [primary, onPrimary] = seen ? [vars["--primary"], vars["--on-primary"]] : [color, readableOn([rgb(color)])];
  return { ...d, color, "--bg": hex(stops[0]), "--text": color, "--muted": color, "--primary": primary, "--on-primary": onPrimary };
}
const hex = (c: RGB) => `#${c.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
function onPicture(d: Decls): Decls {
  const light = /rgba\(\s*255/.test(d["background-image"]);
  const text = d.color ?? (light ? "#111111" : "#ffffff"), under = light ? "#ffffff" : "#111111";
  return { color: text, "--bg": under, "--text": text, "--muted": text, "--primary": text, "--on-primary": under };
}
const block = (sel: string, d: Decls | undefined, vars: Record<string, string>) =>
  d ? `${sel}{${Object.entries(paired(fixed(d), vars)).filter(([k, v]) => !/[<{};]/.test(k + v)).map(([k, v]) => `${k}:${v} !important`).join(";")}}` : "";

// Where a layout made on request applies: its section, or every place its component is.
const PARTS: Record<string, string> = { card: ".pc[data-mine]", productPage: ".pdp", header: ".hd", footer: ".ft", button: ".sf-btn", heading: ".sh", announcement: ".an", shop: ".shop", cart: ".cart-page", productList: ".pl" };
function madeCss(spec: Pick<Spec, "custom">, vars: Record<string, string>): string {
  return Object.entries(spec.custom ?? {}).map(([id, c]) => {
    const root = `.sf ${PARTS[c.of] ?? `[data-mine="${id}"]`}`;
    return c.rules.map((r) => {
      const on = c.tree ? r.on.replace(/\.(?=[a-zA-Z])/g, ".m-") : r.on;
      const sel = /[{},;@<]/.test(on) ? null : on.startsWith(":") ? root + on : `${root}${on && ` ${on}`}`;
      if (!sel) return "";
      const mobile = block(sel, r.mobile, vars);
      return block(sel, r.base, vars) + (sel.includes("::") ? "" : block(`${sel}:hover`, r.hover, vars)) + (mobile && `@media (max-width:820px){${mobile}}`);
    }).join("");
  }).join("");
}

export function styleSheet(spec: Pick<Spec, "styles" | "theme" | "custom">): string {
  const vars = tokens(spec.theme);
  // the merchant's own fine styling comes last, so it wins
  return madeCss(spec, vars) + Object.entries(spec.styles ?? {}).map(([target, s]) => {
    const sel = selector(target);
    if (!sel) return "";
    const mobile = block(sel, s.mobile, vars);
    // a picture behind the whole site shows between the areas that have their own colour, so only what sits on it changes
    if (target === "page" && s.base?.["background-image"]?.includes("url(")) {
      const raw = (d: Decls) => Object.entries(d).filter(([k, v]) => !/[<{};]/.test(k + v)).map(([k, v]) => `${k}:${v}`).join(";");
      const { color: _, ...rest } = s.base;
      return `.sf{${raw(rest)}}.sf main{${raw(onPicture(s.base))};--surface:color-mix(in srgb,var(--text) 10%,var(--bg));--line:color-mix(in srgb,var(--text) 30%,var(--bg))}`;
    }
    return block(sel, s.base, vars) + block(`${sel}:hover`, s.hover, vars) + (mobile && `@media (max-width:820px){${mobile}}`);
  }).join("");
}
