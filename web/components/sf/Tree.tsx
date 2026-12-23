import Link from "next/link";
import type { Custom, TreeNode } from "@/lib/spec";
import { Icon } from "./icons";

type Bag = Record<string, any>;
type Part = {
  bag: Bag; // what {field} means
  lists?: Record<string, Bag[]>; // what "each" repeats
  blocks?: Record<string, (item: Bag | undefined, kids: React.ReactNode[]) => React.ReactNode>; // working pieces
  to?: (href: string) => string | null; // a link as the merchant wrote it, as an address
};

// Class names get a prefix here and in style.ts, so a layout can never pick up styles meant for something else.
const own = (c?: string) => c?.split(" ").map((x) => `m-${x}`).join(" ");

// Draws a layout made on request. It is plain data the backend checked (backend/src/generation/custom.ts):
// only the tags below exist, and all words and links come from the merchant's own content.
export function Tree({ nodes, part, item }: { nodes: TreeNode[]; part: Part; item?: Bag }) {
  return <>{nodes.map((n, i) => (n.each ? (part.lists?.[n.each] ?? []).map((it, k) => <One key={`${i}-${k}`} n={n} part={part} item={{ ...it, n: k + 1 }} />) : <One key={i} n={n} part={part} item={item} />))}</>;
}

const TAGS = new Set(["div", "span", "p", "h1", "h2", "h3", "ul", "ol", "li", "figure", "figcaption", "blockquote", "article", "small", "strong", "em", "hr", "details", "summary"]);
function One({ n, part, item }: { n: TreeNode; part: Part; item?: Bag }) {
  const get = (f: string) => { const v = f.startsWith("item.") ? item?.[f.slice(5)] : part.bag[f]; return v == null || v === false ? "" : String(v); };
  let bound = 0, filled = 0;
  const fill = (t = "") => t.replace(/\{([a-zA-Z0-9.]+)\}/g, (_, f) => { const v = get(f); bound++; if (v) filled++; return v; });
  if (n.show && !get(n.show)) return null;
  const text = fill(n.text);
  // words the merchant left empty take no room, nor does what decorates them
  if (bound && !filled && !n.kids?.length) return null;
  const words = bound && !filled ? "" : text;
  const p = { className: own(n.class), "data-tone": n.tone };
  const raw = n.href ? get(n.href.slice(1, -1)) : "";
  const href = raw ? (part.to ? part.to(raw) : raw) : null;
  const kids = <Tree nodes={n.kids ?? []} part={part} item={item} />;

  if (n.use === "button") return words && href ? <Link href={href} className={["sf-btn", own(n.class)].filter(Boolean).join(" ")} data-c="button">{words}</Link> : null;
  if (n.use === "icon") return <span {...p}><Icon name={words} /></span>;
  if (n.use) {
    const block = part.blocks?.[n.use]?.(item, n.use === "slides" ? (n.kids ?? []).flatMap((k) => (k.each ? (part.lists?.[k.each] ?? []).map((it, i) => <One key={i} n={{ ...k, each: undefined }} part={part} item={{ ...it, n: i + 1 }} />) : [])) : []);
    return block ? (n.class || n.tone ? <div {...p}>{block}</div> : <>{block}</>) : null;
  }
  if (n.img) {
    const src = get(n.img.slice(1, -1));
    // eslint-disable-next-line @next/next/no-img-element
    const pic = src ? <img src={src} alt={get(n.img.includes("item.") ? "item.title" : "name")} loading="lazy" {...p} /> : <div {...p} className={`art art-gradient ${p.className ?? ""}`} aria-hidden="true" />;
    return href ? <Link href={href}>{pic}</Link> : pic;
  }
  const style = words.includes("\n") ? { whiteSpace: "pre-line" as const } : undefined;
  if (href && !n.kids?.some((k) => k.href)) return <Link href={href} {...p} style={style}>{words}{kids}</Link>;
  const Tag = (TAGS.has(n.tag ?? "") ? n.tag : "div") as "div";
  if ((Tag as string) === "hr") return <hr {...p} />;
  return <Tag {...p} style={style}>{words}{kids}</Tag>;
}

export type { Custom };
