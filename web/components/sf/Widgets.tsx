"use client";
/* eslint-disable @next/next/no-img-element */
import { useEffect, useId, useRef, useState } from "react";

export function Slides({ count, children }: { count: number; children: React.ReactNode }) {
  const track = useRef<HTMLDivElement>(null);
  const go = (d: number) => {
    const t = track.current!;
    const end = t.scrollWidth - t.clientWidth - 4;
    t.scrollTo({ left: d > 0 && t.scrollLeft >= end ? 0 : t.scrollLeft + d * (t.firstElementChild as HTMLElement).offsetWidth, behavior: "smooth" });
  };
  return (
    <div className="slides-box">
      <div className="slides-track" ref={track}>{children}</div>
      {count > 1 && <div className="slides-nav"><button type="button" aria-label="Previous slide" onClick={() => go(-1)}>‹</button><button type="button" aria-label="Next slide" onClick={() => go(1)}>›</button></div>}
    </div>
  );
}

// YouTube and Vimeo links play in their own player; anything else is treated as a video file.
export function VideoBox({ src, title }: { src: string; title: string }) {
  if (!src) return <div className="media-empty">Add a video link</div>;
  const yt = src.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([\w-]{11})/)?.[1];
  const vimeo = src.match(/vimeo\.com\/(\d+)/)?.[1];
  const embed = yt ? `https://www.youtube-nocookie.com/embed/${yt}` : vimeo ? `https://player.vimeo.com/video/${vimeo}` : "";
  return embed ? <iframe title={title || "Video"} src={embed} loading="lazy" allow="fullscreen; encrypted-media; picture-in-picture" /> : <video src={src} controls preload="metadata" />;
}

export function Countdown({ end }: { end: string }) {
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setLeft(Math.max(0, Math.floor((new Date(end).getTime() - Date.now()) / 1000)));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [end]);
  const n = end && left !== null ? left : 0;
  return (
    <div className="clock" role="timer">
      {[["Days", Math.floor(n / 86400)], ["Hours", Math.floor(n / 3600) % 24], ["Minutes", Math.floor(n / 60) % 60], ["Seconds", n % 60]].map(([l, v]) => <div key={l}><b>{String(v).padStart(2, "0")}</b><span>{l}</span></div>)}
    </div>
  );
}

export function TabBox({ items }: { items: { title: string; text: string; image: string }[] }) {
  const [on, setOn] = useState(0);
  const id = useId();
  const keys = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const d = ["ArrowRight", "ArrowDown"].includes(e.key) ? 1 : ["ArrowLeft", "ArrowUp"].includes(e.key) ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const next = (on + d + items.length) % items.length;
    setOn(next); (e.currentTarget.children[next] as HTMLElement).focus();
  };
  return (
    <div className="tabs-box">
      <div className="tabs-list" role="tablist" onKeyDown={keys}>
        {items.map((t, i) => <button key={i} type="button" role="tab" id={`${id}t${i}`} aria-controls={`${id}p${i}`} aria-selected={on === i} tabIndex={on === i ? 0 : -1} onClick={() => setOn(i)}>{t.title}</button>)}
      </div>
      {items.map((t, i) => (
        <div key={i} className="tabs-panel" role="tabpanel" id={`${id}p${i}`} aria-labelledby={`${id}t${i}`} hidden={on !== i}>
          {t.image && <div className="tabs-media art"><img src={t.image} alt="" loading="lazy" /></div>}
          <div className="prose">{t.text.split(/\n{2,}/).map((p, k) => <p key={k}>{p}</p>)}</div>
        </div>
      ))}
    </div>
  );
}

// Two pictures on top of each other; a slider decides how much of the first one shows.
export function Compare({ before, after, labels }: { before: string; after: string; labels: [string, string] }) {
  const [at, setAt] = useState(50);
  if (!before || !after) return <div className="media-empty">Add both pictures to compare them</div>;
  return (
    <div className="cmp" style={{ ["--at" as string]: `${at}%` }}>
      <img src={after} alt={labels[1]} /><img className="cmp-top" src={before} alt={labels[0]} />
      <span className="cmp-l">{labels[0]}</span><span className="cmp-r">{labels[1]}</span><i aria-hidden="true" />
      <input type="range" min={0} max={100} value={at} aria-label={`${labels[0]} / ${labels[1]}`} onChange={(e) => setAt(Number(e.target.value))} />
    </div>
  );
}
