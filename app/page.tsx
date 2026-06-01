"use client";

import Link from "next/link";
import { motion } from "framer-motion";

const reveal = {
  hidden: { opacity: 0, y: 40 },
  show: { opacity: 1, y: 0 }
};

export default function LandingPage() {
  return (
    <main className="min-h-screen bg-ink text-paper">
      <motion.section
        className="relative flex min-h-screen flex-col justify-between border-b border-amber px-5 py-5 md:px-10"
        initial="hidden"
        animate="show"
        variants={{ show: { transition: { staggerChildren: 0.12 } } }}
      >
        <div className="grid flex-1 content-center gap-8 lg:grid-cols-[1.25fr_.75fr]">
          <div className="line-reveal">
            <motion.h1
              variants={reveal}
              className="font-display text-[25vw] leading-[0.82] tracking-[0.08em] text-paper md:text-[16vw] lg:text-[12vw]"
            >
              FRAME
              <br />
              CRAFT
            </motion.h1>
          </div>
          <motion.div variants={reveal} className="flex max-w-xl flex-col justify-end gap-8 border-l border-amber pl-5 lg:self-end">
            <p className="font-mono text-sm uppercase leading-7 tracking-[0.18em] text-paper md:text-base">
              Drop images. Get a story. Get a video.
            </p>
            <Link
              href="/studio"
              className="w-fit bg-amber px-8 py-4 font-display text-3xl tracking-[0.08em] text-ink transition hover:bg-paper"
            >
              START CREATING →
            </Link>
          </motion.div>
        </div>
        <motion.div variants={reveal} className="grid border-t border-amber font-mono text-xs uppercase tracking-[0.18em] md:grid-cols-3">
          {["AI ANALYSIS", "STORY GENERATION", "VIDEO OUTPUT"].map((item) => (
            <div key={item} className="border-b border-amber py-4 md:border-b-0 md:border-r md:px-5 last:md:border-r-0">
              {item}
            </div>
          ))}
        </motion.div>
      </motion.section>
    </main>
  );
}
