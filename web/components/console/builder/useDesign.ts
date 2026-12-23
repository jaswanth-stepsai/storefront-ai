"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { api, ApiError, type StorefrontRow } from "@/lib/api";
import type { Spec } from "@/lib/spec";

type View = StorefrontRow & { spec: Spec; draft: Spec | null; unpublished: boolean; preview_slug: string; rev: number };

// The draft being edited: every change is kept by itself and can be undone. Shoppers see it only after publish.
export function useDesign(slug: string) {
  const [spec, setSpec] = useState<Spec | null>(null);
  const [state, setState] = useState<"saved" | "saving" | "error">("saved");
  const [error, setError] = useState("");
  const [conflict, setConflict] = useState(false);
  const base = useRef<number | undefined>(undefined); // the revision our design is built on
  const [unpublished, setUnpublished] = useState(false);
  const [preview, setPreview] = useState("");
  const [rev, setRev] = useState(0);
  const latest = useRef<Spec | null>(null);
  const past = useRef<Spec[]>([]);
  const future = useRef<Spec[]>([]);
  const timer = useRef<number>(0);
  const queue = useRef<Promise<void>>(Promise.resolve());
  const dirty = useRef(false);
  const lastEdit = useRef(0);

  const show = useCallback((s: Spec) => { latest.current = s; setSpec(s); }, []);
  const apply = useCallback((f: View) => { base.current = f.rev; setUnpublished(f.unpublished); setPreview(f.preview_slug); }, []);
  const load = useCallback(async () => {
    const { storefront: f } = await api<{ storefront: View }>(`/platform/storefronts/${slug}`);
    apply(f); show(f.draft ?? f.spec);
  }, [slug, show, apply]);
  useEffect(() => { load().catch((e) => { setState("error"); setError(e.message); }); }, [load]);

  // saves run one after another, so an older design can never overwrite a newer one
  const flush = useCallback(() => {
    clearTimeout(timer.current);
    queue.current = queue.current.then(async () => {
      if (!dirty.current) return;
      dirty.current = false;
      try {
        apply((await api<{ storefront: View }>(`/platform/storefronts/${slug}`, { method: "PATCH", json: { spec: latest.current, rev: base.current } })).storefront);
        if (!dirty.current) setState("saved");
        setError(""); setConflict(false); setRev((x) => x + 1);
      } catch (e) { dirty.current = true; setState("error"); setError((e as Error).message); setConflict(e instanceof ApiError && e.status === 409); }
    });
    return queue.current;
  }, [slug, apply]);
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => { if (dirty.current) e.preventDefault(); };
    window.addEventListener("beforeunload", warn);
    return () => { window.removeEventListener("beforeunload", warn); flush(); };
  }, [flush]);

  const commit = useCallback((next: Spec) => {
    show(next); dirty.current = true; setState("saving");
    clearTimeout(timer.current);
    timer.current = window.setTimeout(flush, 600);
  }, [flush, show]);

  const change = useCallback((next: Spec) => {
    // typing in a box is one step to undo, not one per letter
    if (latest.current && Date.now() - lastEdit.current > 800) past.current = [...past.current.slice(-49), latest.current];
    lastEdit.current = Date.now(); future.current = [];
    commit(next);
  }, [commit]);

  const step = useCallback((from: typeof past, to: typeof past) => {
    const next = from.current.pop();
    if (!next || !latest.current) return;
    to.current.push(latest.current); lastEdit.current = 0;
    commit(next);
  }, [commit]);

  // for changes the server makes (AI, shuffle, loading a version, publish): save ours first, then load theirs
  const remote = useCallback(async (work: () => Promise<unknown>) => {
    await flush();
    if (dirty.current) throw new Error("Your last change could not be saved. Please try again.");
    const before = latest.current;
    await work();
    await load();
    if (before && JSON.stringify(before) !== JSON.stringify(latest.current)) { past.current.push(before); future.current = []; }
    lastEdit.current = 0; setRev((x) => x + 1);
  }, [flush, load]);

  // two people changed the design: take the other one, or put ours on top of it
  const settle = useCallback(async (mine: boolean) => {
    try {
      if (mine) base.current = undefined; else { dirty.current = false; await load(); setState("saved"); setError(""); setRev((x) => x + 1); }
      setConflict(false);
      if (mine) await flush();
    } catch (e) { setError((e as Error).message); }
  }, [flush, load]);

  return {
    conflict, settle, spec, change, state, error, unpublished, preview, rev, remote, flush, undo: () => step(past, future), redo: () => step(future, past),
    canUndo: past.current.length > 0, canRedo: future.current.length > 0,
  };
}
