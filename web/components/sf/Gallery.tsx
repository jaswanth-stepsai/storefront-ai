"use client";
import { useState } from "react";

// One markup for every product page: the layout decides whether images are swapped, stacked, tiled or swiped.
export default function Gallery({ images, alt }: { images: string[]; alt: string }) {
  const [i, setI] = useState(0);
  if (!images.length) return <div className="gal"><div className="gal-stage"><div className="art art-gradient" data-on="true" /></div></div>;
  return (
    <div className="gal" data-n={images.length}>
      <div className="gal-stage">{images.map((src, k) => /* eslint-disable-next-line @next/next/no-img-element */ <img key={k} src={src} alt={k ? "" : alt} data-on={k === i} />)}</div>
      {images.length > 1 && (
        <div className="gal-thumbs">
          {images.map((src, k) => (
            <button key={k} aria-label={`Image ${k + 1}`} aria-pressed={k === i} onClick={() => setI(k)}>{/* eslint-disable-next-line @next/next/no-img-element */}<img src={src} alt="" /></button>
          ))}
        </div>
      )}
    </div>
  );
}
