"use client";
import { PencilSquare, Trash } from "@medusajs/icons";
import { Button, usePrompt } from "@medusajs/ui";
import type { Custom, Spec } from "@/lib/spec";
import { LayoutPicker, Thumb, thumbsFor } from "./thumbs";
import { Block, Hint, RowMenu, cx } from "./ui";

export type SavedLayout = { id: string; part: string; name: string; data: Custom };
export type Target = { section?: string; part?: string };
export type Own = {
  list: SavedLayout[];
  open: (on: Target, from?: string) => void; // the page where layouts are made
  use: (l: SavedLayout, on: Target) => void;
  remove: (id: string) => void;
};

// Every layout of one part: the merchant's own and the built-in ones.
export default function Layouts({ kind, value, variants, mine, spec, own, on, onChange, action }: {
  kind: string; value: string; variants: [string, string][]; mine?: string; spec: Spec; own: Own; on: Target; onChange: (v: string) => void; action?: React.ReactNode;
}) {
  const prompt = usePrompt();
  // the one in use here may have been made by someone else on the team
  const used = mine ? spec.custom?.[mine] : undefined;
  const saved = own.list.filter((l) => l.part === kind);
  const list = used && !saved.some((l) => l.id === mine) ? [{ id: mine!, part: kind, name: used.name, data: used }, ...saved] : saved;
  async function remove(l: SavedLayout) {
    if (await prompt({ title: `Delete “${l.name}”?`, description: "Storefronts that use it keep it.", confirmText: "Delete", cancelText: "Keep" })) own.remove(l.id);
  }
  return (
    <>
      <Block title="Your layouts" fixed>
        {list.length > 0 ? (
          <div className="flex flex-col gap-1">
            {list.map((l) => (
              <div key={l.id} className={cx("group flex items-center rounded-md", l.id === mine ? "bg-ui-bg-highlight" : "hover:bg-ui-bg-base-hover")}>
                <button type="button" aria-pressed={l.id === mine} onClick={() => own.use(l, on)} className="flex min-w-0 flex-1 items-center gap-3 p-2 text-left">
                  <span className="w-12 shrink-0 rounded bg-ui-bg-subtle p-1 text-ui-fg-muted"><Thumb art={thumbsFor(kind)[l.data.base]} className="block" /></span>
                  <span className={cx("truncate text-[13px]", l.id === mine && "font-medium")}>{l.name}</span>
                </button>
                <RowMenu label={l.name} items={[["Change", PencilSquare, () => own.open(on, l.id)], ...(saved.includes(l) ? [["Delete", Trash, () => remove(l)] as [string, typeof Trash, () => void]] : [])]} />
              </div>
            ))}
          </div>
        ) : <Hint>Nothing here fits? Describe the layout you want and AI makes it.</Hint>}
        <Button type="button" size="small" variant="secondary" className="w-full" onClick={() => own.open(on)}>Create a layout</Button>
      </Block>
      <Block title="Built-in layouts" fixed action={action}>
        <LayoutPicker kind={kind} value={used ? "" : value} variants={variants} onChange={onChange} />
      </Block>
    </>
  );
}
