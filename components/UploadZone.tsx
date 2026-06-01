"use client";

import { useRef, useState } from "react";
import type { UploadedImage } from "@/lib/types";

const MAX_IMAGES = Number(process.env.NEXT_PUBLIC_GEMINI_MAX_IMAGES || 12);

interface UploadZoneProps {
  images: UploadedImage[];
  onImages: (images: UploadedImage[]) => void;
  error: boolean;
}

export function UploadZone({ images, onImages, error }: UploadZoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  function addFiles(fileList: FileList | null) {
    if (!fileList) return;
    const allowed = Array.from(fileList)
      .filter((file) => ["image/jpeg", "image/png", "image/webp"].includes(file.type))
      .slice(0, Math.max(0, MAX_IMAGES - images.length))
      .map((file) => ({
        id: `${file.name}-${file.lastModified}-${crypto.randomUUID()}`,
        file,
        url: URL.createObjectURL(file),
        tag: ""
      }));
    onImages([...images, ...allowed].slice(0, MAX_IMAGES));
  }

  return (
    <div>
      <div className="mb-4 flex items-end justify-between gap-5">
        <h2 className="font-display text-6xl tracking-[0.08em]">UPLOAD IMAGES</h2>
        <span className="font-display text-5xl tracking-[0.08em] text-amber">
          {String(images.length).padStart(2, "0")} / {MAX_IMAGES}
        </span>
      </div>
      <button
        type="button"
        className={`relative min-h-56 w-full border border-amber bg-ink p-6 text-left ${error ? "animate-shake" : ""}`}
        onClick={() => inputRef.current?.click()}
        onDragEnter={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragOver={(event) => event.preventDefault()}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          addFiles(event.dataTransfer.files);
        }}
      >
        <svg className="pointer-events-none absolute inset-0 h-full w-full" preserveAspectRatio="none">
          <rect
            x="1"
            y="1"
            width="calc(100% - 2px)"
            height="calc(100% - 2px)"
            fill="none"
            stroke="#F5A623"
            strokeWidth="2"
            pathLength="100"
            strokeDasharray="100"
            strokeDashoffset={dragging ? "0" : "100"}
            className="transition-all duration-700"
          />
        </svg>
        <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={(event) => addFiles(event.target.files)} />
        <div className="grid h-full content-between gap-10">
          <p className="font-display text-5xl tracking-[0.08em] text-paper">DROP FILES HERE</p>
          <p className="max-w-md font-mono text-xs uppercase leading-6 tracking-[0.14em] text-paper/70">
            JPG / PNG / WEBP. 12 IMAGES MAX — FREE TIER SAFE ✓
          </p>
        </div>
      </button>
    </div>
  );
}
