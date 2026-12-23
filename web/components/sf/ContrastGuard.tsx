"use client";
import { useEffect } from "react";
import { contrast, readableOn, rgb, type RGB } from "@/lib/style";

type C = [number, number, number, number];
const COLOR = /(rgba?|color)\(([^()]*)\)/g;
function parse(fn: string, body: string): C | null {
  const n = body.replace("srgb", "").match(/-?[\d.]+/g)?.map(Number);
  if (!n || n.length < 3) return null;
  const k = fn === "color" ? 255 : 1;
  return [n[0] * k, n[1] * k, n[2] * k, n[3] ?? 1];
}
const colors = (css: string) => [...css.matchAll(COLOR)].map((m) => parse(m[1], m[2])).filter((c): c is C => !!c);
const over = ([r, g, b, a]: C, under: RGB): RGB => [r * a + under[0] * (1 - a), g * a + under[1] * (1 - a), b * a + under[2] * (1 - a)];

// The colours actually behind an element, or null when it sits on a picture with nothing solid in between.
function behind(el: Element): RGB[] | null {
  const chain: CSSStyleDeclaration[] = [];
  for (let e: Element | null = el; e; e = e.classList.contains("sf") ? null : e.parentElement) {
    if (e.matches('[data-tone="media"]')) return null;
    chain.push(getComputedStyle(e));
  }
  let under: RGB[] | null = [rgb("#ffffff")];
  for (const s of chain.reverse()) {
    const [fill] = colors(s.backgroundColor);
    if (fill?.[3] === 1) under = [[fill[0], fill[1], fill[2]]];
    else if (fill?.[3] && under) under = under.map((u) => over(fill, u));
    if (s.backgroundImage.includes("url(")) { under = null; continue; }
    const stops = s.backgroundImage.includes("gradient") ? colors(s.backgroundImage) : [];
    if (stops.length && stops.every((c) => c[3] === 1)) under = stops.map((c) => [c[0], c[1], c[2]]);
  }
  return under;
}

// Last line of defence: whatever a layout, a custom style or the AI did, text stays visible.
export default function ContrastGuard() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".sf");
    if (!root) return;
    let timer = 0;
    const run = () => {
      root.querySelectorAll<HTMLElement>("[data-fixed]").forEach((e) => { e.style.removeProperty("color"); delete e.dataset.fixed; });
      const fixes: [HTMLElement, string][] = [];
      root.querySelectorAll<HTMLElement>("*").forEach((el) => {
        if (!(el instanceof HTMLElement)) return;
        const hasText = el.matches("input, textarea, select") || [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim());
        if (!hasText) return;
        const s = getComputedStyle(el);
        const [fg] = colors(s.color);
        if (!fg || s.visibility === "hidden") return;
        const bg = behind(el);
        if (bg && bg.some((b) => contrast(over(fg, b), b) < 3)) fixes.push([el, readableOn(bg)]);
      });
      for (const [el, color] of fixes) { el.style.setProperty("color", color, "important"); el.dataset.fixed = "1"; }
    };
    const later = () => { clearTimeout(timer); timer = window.setTimeout(run, 350); };
    later();
    const watch = new MutationObserver(later);
    watch.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ["class", "aria-pressed", "open", "data-on"] });
    return () => { watch.disconnect(); clearTimeout(timer); };
  }, []);
  return null;
}
