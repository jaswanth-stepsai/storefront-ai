"use client";
import { useRef, useState } from "react";
import type { Product } from "@/lib/medusa";
import { ProductCard, type Words } from "./ProductCard";

const SCROLLERS = new Set(["slider", "peek", "spotlight"]);

export function ProductList({ products, base, variant, card, words, cols = 3 }: { products: Product[]; base: string; variant: string; card: string; words: Words; cols?: number }) {
  const track = useRef<HTMLDivElement>(null);
  const [tab, setTab] = useState("");
  if (!products.length) return <div className="empty">No products found.</div>;
  const tabs = variant === "tabs" ? [...new Map(products.flatMap((p) => (p.collection ? [[p.collection.id, p.collection.title]] : [])))] : [];
  const shown = tab ? products.filter((p) => p.collection?.id === tab) : products;
  const cards = shown.map((p) => <ProductCard key={p.id} p={p} base={base} variant={card} words={words} />);
  const scroll = (d: number) => track.current?.scrollBy({ left: d * track.current.clientWidth * 0.8, behavior: "smooth" });
  return (
    <div className="pl" data-c="productList" data-v={variant} style={{ ["--cols" as string]: cols }}>
      {tabs.length > 1 && (
        <div className="pl-tabs">
          {[["", "All"], ...tabs].map(([id, label]) => <button key={id} aria-pressed={tab === id} onClick={() => setTab(id)}>{label}</button>)}
        </div>
      )}
      <div className="pl-track" ref={track}>
        {cards}
        {/* a second copy makes the scrolling strip loop without a gap */}
        {variant === "marquee" && <div className="pl-copy" aria-hidden="true" inert>{cards}</div>}
      </div>
      {SCROLLERS.has(variant) && shown.length > 1 && (
        <div className="pl-arrows">
          <button aria-label="Previous" onClick={() => scroll(-1)}>←</button>
          <button aria-label="Next" onClick={() => scroll(1)}>→</button>
        </div>
      )}
    </div>
  );
}
