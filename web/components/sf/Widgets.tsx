"use client";
import { useEffect, useRef, useState } from "react";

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
