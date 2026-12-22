"use client";
import { useState } from "react";

export default function Gallery({ images, alt }: { images: string[]; alt: string }) {
  const [i, setI] = useState(0);
  if (!images.length) return <div className="thumb" />;
  return (
    <div className="gallery">
      <div className="thumb">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={images[i]} alt={alt} /></div>
      {images.length > 1 && (
        <div className="thumbs">
          {images.map((src, k) => (
            <button key={k} aria-label={`Image ${k + 1}`} aria-pressed={k === i} onClick={() => setI(k)}>{/* eslint-disable-next-line @next/next/no-img-element */}<img src={src} alt="" /></button>
          ))}
        </div>
      )}
    </div>
  );
}
