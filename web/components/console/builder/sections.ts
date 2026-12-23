import type { Section } from "@/lib/spec";
import type { Catalog } from "./fields";

export const newId = () => Math.random().toString(36).slice(2, 8);

export const make = (catalog: Catalog, type: string, variant = catalog.sections[type].variants[0][0]): Section => ({ ...structuredClone(catalog.starts[type].content), type, id: newId(), variant, tone: "page" }) as Section;
// the fields a merchant writes, as opposed to how the section looks
const LOOK = new Set(["id", "type", "variant", "mine", "tone", "hidden", "card", "show", "anim", "pad", "wide", "align", "height", "edge", "texture", "anchor", "from", "until"]);
// the drawn picture style comes last, and only matters while there is no picture
export const contentOf = (s: Section) => Object.entries(s).filter(([k]) => !LOOK.has(k) && !(k === "style" && s.image)).sort(([a], [b]) => Number(a === "style") - Number(b === "style"));
export const summary = (s: Section) => String(s.headline || s.title || s.text || s.product || s.items?.[0]?.headline || s.items?.[0]?.title || s.items?.[0]?.text || "").slice(0, 40);
export const move = <T,>(list: T[], from: number, to: number) => { const n = [...list]; const [m] = n.splice(from, 1); n.splice(to, 0, m); return n; };
