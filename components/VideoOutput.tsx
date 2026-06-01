"use client";

/* eslint-disable @next/next/no-img-element */

import { motion } from "framer-motion";
import type { UploadedImage } from "@/lib/types";
import { StoryScript } from "./StoryScript";

interface VideoOutputProps {
  images: UploadedImage[];
  processing: boolean;
  videoUrl?: string;
  script: string[];
  captions: string[];
  duration: number;
}

export function VideoOutput({ images, processing, videoUrl, script, captions, duration }: VideoOutputProps) {
  return (
    <div className="space-y-8">
      <div className="min-h-80 border border-amber bg-ink">
        {videoUrl ? (
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.45 }} className="p-3">
            <video src={videoUrl} controls className="aspect-video w-full bg-black object-contain" />
          </motion.div>
        ) : processing ? (
          <div className="flex h-80 items-center overflow-hidden">
            <div className="flex min-w-[200%] animate-marquee gap-3">
              {[...images, ...images].map((image, index) => (
                <img key={`${image.id}-${index}`} src={image.url} alt="" className="h-56 w-72 border border-amber object-cover opacity-80" />
              ))}
            </div>
          </div>
        ) : (
          <div className="grid h-80 place-items-center p-8 text-center">
            <p className="font-display text-5xl tracking-[0.08em] text-paper/50">OUTPUT REEL STANDBY</p>
          </div>
        )}
      </div>
      {videoUrl ? (
        <a href={videoUrl} download="framecraft-output.mp4" className="block w-full bg-amber px-6 py-4 text-center font-display text-3xl tracking-[0.08em] text-ink hover:bg-paper">
          DOWNLOAD MP4 ↓
        </a>
      ) : null}
      <StoryScript script={script} captions={captions} duration={duration} />
    </div>
  );
}
