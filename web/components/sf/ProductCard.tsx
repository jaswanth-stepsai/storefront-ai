"use client";
import Link from "next/link";
import type { Product } from "@/lib/medusa";
import { useMyCard } from "./Mine";
import { isNew, priceOf, productBag } from "./product";
import { Tree } from "./Tree";

export type Words = Record<string, string>;

export function ProductCard({ p, base, variant, words }: { p: Product; base: string; variant: string; words: Words }) {
  const mine = useMyCard(variant);
  if (mine?.layout.tree) return <Link href={`${base}/p/${p.handle}`} className="pc" data-c="productCard" data-v="mine" data-mine={mine.id} suppressHydrationWarning><Tree nodes={mine.layout.tree} part={{ bag: productBag(p, words) }} /></Link>;
  return (
    <Link href={`${base}/p/${p.handle}`} className="pc" data-c="productCard" data-v={variant} data-mine={mine?.id}>
      <div className="pc-media" data-p="media">
        {p.thumbnail && /* eslint-disable-next-line @next/next/no-img-element */ <img src={p.thumbnail} alt={p.title} loading="lazy" />}
        {p.images[1] && /* eslint-disable-next-line @next/next/no-img-element */ <img className="alt" src={p.images[1]} alt="" loading="lazy" />}
        {isNew(p) && <span className="pc-badge pc-new" suppressHydrationWarning>{words.newBadge}</span>}
        {p.soldOut && <span className="pc-badge" data-p="badge">{words.soldOut}</span>}
      </div>
      <div className="pc-body">
        {p.collection && <span className="pc-tag" data-p="tag">{p.collection.title}</span>}
        <span className="pc-title" data-p="title">{p.title}</span>
        <span className="pc-desc">{p.description}</span>
        <span className="pc-price" data-p="price">{priceOf(p)}</span>
        <span className="pc-cta" data-p="cta">{words.view}</span>
      </div>
    </Link>
  );
}
