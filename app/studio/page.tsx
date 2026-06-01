"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { AgentPipeline } from "@/components/AgentPipeline";
import { ApiKeyInput } from "@/components/ApiKeyInput";
import { ConfigPanel } from "@/components/ConfigPanel";
import { FilmStrip } from "@/components/FilmStrip";
import { UploadZone } from "@/components/UploadZone";
import { VideoOutput } from "@/components/VideoOutput";
import { GeminiClient } from "@/lib/gemini";
import type { GeminiProgress, PipelineStep, StudioConfig, UploadedImage } from "@/lib/types";

const initialSteps: PipelineStep[] = [
  { label: "ANALYZING IMAGES WITH GEMINI VISION", status: "idle", eta: "~60s" },
  { label: "GENERATING NARRATIVE SCRIPT", status: "idle", eta: "~10s" },
  { label: "SEQUENCING FRAMES", status: "idle", eta: "~05s" },
  { label: "WRITING CAPTIONS", status: "idle", eta: "~05s" },
  { label: "ASSEMBLING VIDEO WITH FFMPEG", status: "idle", eta: "~45s" }
];

const reveal = {
  hidden: { opacity: 0, y: 40 },
  show: { opacity: 1, y: 0 }
};

export default function StudioPage() {
  const [apiKey, setApiKey] = useState("");
  const [images, setImages] = useState<UploadedImage[]>([]);
  const [activeImage, setActiveImage] = useState<string>();
  const [config, setConfig] = useState<StudioConfig>({ theme: "DOCUMENTARY", customTheme: "", duration: 45, captionStyle: "CINEMATIC" });
  const [steps, setSteps] = useState<PipelineStep[]>(initialSteps);
  const [progressText, setProgressText] = useState("");
  const [engineProgress, setEngineProgress] = useState<number>();
  const [videoUrl, setVideoUrl] = useState<string>();
  const [script, setScript] = useState<string[]>([]);
  const [captions, setCaptions] = useState<string[]>([]);
  const [processing, setProcessing] = useState(false);
  const [uploadError, setUploadError] = useState(false);
  const [inlineError, setInlineError] = useState("");

  const apiCalls = useMemo(() => (images.length ? images.length + 1 : 0), [images.length]);

  function updateStep(index: number, status: PipelineStep["status"]) {
    setSteps((current) => current.map((step, stepIndex) => (stepIndex === index ? { ...step, status } : step)));
  }

  function handleGeminiProgress(progress: GeminiProgress) {
    if (progress.phase === "ANALYSIS") {
      setProgressText(`ANALYZING IMAGE ${progress.imageIndex} OF ${progress.imageCount}...`);
    }
    if (progress.phase === "STORY") {
      setProgressText("GENERATING NARRATIVE SCRIPT...");
    }
    if (progress.phase === "RATE_LIMIT" || progress.phase === "RATE_QUEUE") {
      setProgressText(`GEMINI RATE LIMIT — WAIT ${progress.waitSeconds}s AND RETRY`);
    }
  }

  async function generate() {
    if (!images.length) {
      setUploadError(true);
      setInlineError("UPLOAD REQUIRED — ADD AT LEAST ONE IMAGE");
      window.setTimeout(() => setUploadError(false), 450);
      return;
    }
    if (!apiKey) {
      setInlineError("GEMINI API KEY REQUIRED");
      return;
    }

    setProcessing(true);
    setInlineError("");
    setVideoUrl(undefined);
    setScript([]);
    setCaptions([]);
    setSteps(initialSteps.map((step) => ({ ...step, status: "idle" })));

    try {
      const client = new GeminiClient(apiKey, handleGeminiProgress);
      updateStep(0, "active");
      const analyses = await client.analyzeImages(images);
      updateStep(0, "done");

      updateStep(1, "active");
      const story = await client.generateStory(analyses, images, config.theme, config.customTheme);
      updateStep(1, "done");
      updateStep(2, "done");
      updateStep(3, "done");
      setScript(story.narration);
      setCaptions(story.captions);
      setProgressText("ASSEMBLING VIDEO WITH FFMPEG...");

      updateStep(4, "active");
      const { assembleVideo } = await import("@/lib/ffmpeg");
      const output = await assembleVideo({
        images,
        sequence: sanitizeSequence(story.sequence, images.length),
        captions: story.captions,
        duration: config.duration,
        captionStyle: config.captionStyle,
        onProgress: (progress, message) => {
          setEngineProgress(progress);
          setProgressText(`${message} ${progress}%`);
        }
      });
      setVideoUrl(output);
      updateStep(4, "done");
      setProgressText("VIDEO READY");
    } catch (error) {
      const message = error instanceof Error ? error.message : "UNKNOWN_ERROR";
      if (message.includes("429") || message.includes("GEMINI_RATE_LIMIT")) {
        setInlineError("GEMINI RATE LIMIT — WAIT 60s AND RETRY");
      } else if (message.includes("FFMPEG") || message.includes("NO_ORDERED_IMAGES")) {
        setInlineError("VIDEO ENGINE ERROR — TRY FEWER IMAGES OR SHORTER DURATION");
      } else {
        setInlineError(message === "MISSING_GEMINI_API_KEY" ? "GEMINI API KEY REQUIRED" : `FRAMECRAFT ERROR — ${message}`);
      }
      setSteps((current) => current.map((step) => (step.status === "active" ? { ...step, status: "error" } : step)));
    } finally {
      setProcessing(false);
    }
  }

  return (
    <main className="min-h-screen bg-ink text-paper">
      <motion.div
        className="grid gap-0 lg:grid-cols-[minmax(0,1.05fr)_minmax(360px,.95fr)]"
        initial="hidden"
        animate="show"
        variants={{ show: { transition: { staggerChildren: 0.12 } } }}
      >
        <motion.section variants={reveal} className="border-r border-amber px-5 py-6 md:px-8">
          <header className="mb-8 border-b border-amber pb-5">
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-amber">THE PIPELINE</p>
            <h1 className="font-display text-7xl leading-none tracking-[0.08em] md:text-8xl">FRAMECRAFT STUDIO</h1>
          </header>

          <div className="space-y-12">
            <ApiKeyInput value={apiKey} onChange={setApiKey} />
            <StepShell number="01">
              <UploadZone images={images} onImages={setImages} error={uploadError} />
              <FilmStrip
                images={images}
                activeId={activeImage}
                onActive={setActiveImage}
                onTag={(id, tag) => setImages((current) => current.map((image) => (image.id === id ? { ...image, tag } : image)))}
              />
            </StepShell>
            <StepShell number="02">
              <h2 className="mb-5 font-display text-6xl tracking-[0.08em]">CONFIGURE</h2>
              <ConfigPanel config={config} onChange={setConfig} />
            </StepShell>
            <StepShell number="03">
              <h2 className="mb-5 font-display text-6xl tracking-[0.08em]">GENERATE</h2>
              <button
                type="button"
                onClick={generate}
                disabled={processing}
                className="mb-5 w-full bg-amber px-6 py-4 font-display text-3xl tracking-[0.08em] text-ink transition hover:bg-paper disabled:cursor-not-allowed disabled:opacity-60"
              >
                {processing ? "GENERATING..." : "GENERATE VIDEO →"}
              </button>
              {inlineError ? <p className="mb-4 font-mono text-xs uppercase leading-5 tracking-[0.12em] text-amber">{inlineError}</p> : null}
              <AgentPipeline steps={steps} progressText={progressText} apiCalls={apiCalls} withinLimit={apiCalls <= 13} loadingProgress={engineProgress} />
            </StepShell>
          </div>
        </motion.section>

        <motion.section variants={reveal} className="min-h-screen px-5 py-6 md:px-8">
          <header className="mb-8 border-b border-amber pb-5">
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-amber">THE OUTPUT</p>
            <h2 className="font-display text-7xl leading-none tracking-[0.08em] md:text-8xl">PREVIEW</h2>
          </header>
          <VideoOutput images={images} processing={processing} videoUrl={videoUrl} script={script} captions={captions} duration={config.duration} />
        </motion.section>
      </motion.div>
    </main>
  );
}

function StepShell({ number, children }: { number: string; children: React.ReactNode }) {
  return (
    <section className="relative border-t border-amber pt-8">
      <span className="pointer-events-none absolute right-0 top-2 font-display text-9xl leading-none tracking-[0.08em] text-amber/10">{number}</span>
      <div className="relative">{children}</div>
    </section>
  );
}

function sanitizeSequence(sequence: number[], count: number) {
  const valid = sequence.filter((index) => Number.isInteger(index) && index >= 0 && index < count);
  const missing = Array.from({ length: count }, (_, index) => index).filter((index) => !valid.includes(index));
  return [...valid, ...missing];
}
