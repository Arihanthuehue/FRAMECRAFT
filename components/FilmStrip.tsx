"use client";

/* eslint-disable @next/next/no-img-element */

import type { UploadedImage } from "@/lib/types";

interface FilmStripProps {
  images: UploadedImage[];
  activeId?: string;
  onActive: (id: string) => void;
  onTag: (id: string, tag: string) => void;
}

export function FilmStrip({ images, activeId, onActive, onTag }: FilmStripProps) {
  const active = images.find((image) => image.id === activeId);

  if (!images.length) return null;

  return (
    <div className="mt-5">
      <div className="grid gap-2 md:flex md:overflow-x-auto">
        {images.map((image, index) => (
          <button
            key={image.id}
            type="button"
            onClick={() => onActive(image.id)}
            className={`relative h-28 border bg-ink md:w-28 md:min-w-28 ${activeId === image.id ? "border-amber" : "border-paper/30"}`}
          >
            <img src={image.url} alt="" className="h-full w-full object-cover opacity-80" />
            <span className="absolute left-1 top-1 bg-ink px-1 font-mono text-[10px] text-amber">{String(index + 1).padStart(2, "0")}</span>
          </button>
        ))}
      </div>
      {active ? (
        <div className="mt-3">
          <label className="mb-2 block font-mono text-xs uppercase tracking-[0.14em] text-amber">Tags / description for selected frame</label>
          <input className="brutal-input font-mono text-sm" value={active.tag} onChange={(event) => onTag(active.id, event.target.value)} />
        </div>
      ) : null}
    </div>
  );
}
