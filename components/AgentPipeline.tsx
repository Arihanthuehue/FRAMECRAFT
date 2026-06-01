"use client";

import type { PipelineStep } from "@/lib/types";

interface AgentPipelineProps {
  steps: PipelineStep[];
  progressText?: string;
  apiCalls: number;
  withinLimit: boolean;
  loadingProgress?: number;
}

export function AgentPipeline({ steps, progressText, apiCalls, withinLimit, loadingProgress }: AgentPipelineProps) {
  return (
    <div className="space-y-5">
      <div className="border border-amber">
        {steps.map((step) => (
          <div key={step.label} className="grid grid-cols-[24px_1fr_auto] items-center gap-3 border-b border-amber p-4 last:border-b-0">
            <span
              className={`h-3 w-3 border border-amber ${
                step.status === "active" ? "animate-pulseAmber bg-amber" : step.status === "done" ? "bg-amber" : "bg-ink"
              }`}
            />
            <span className="font-mono text-xs uppercase tracking-[0.12em] text-paper">{step.label}</span>
            <span className="font-mono text-xs text-amber">{step.status === "done" ? "✓" : step.eta || ""}</span>
          </div>
        ))}
      </div>
      {typeof loadingProgress === "number" ? (
        <div>
          <div className="mb-2 flex justify-between font-mono text-xs uppercase tracking-[0.12em] text-amber">
            <span>LOADING VIDEO ENGINE...</span>
            <span>{loadingProgress}%</span>
          </div>
          <div className="h-2 border border-amber">
            <div className="h-full bg-amber" style={{ width: `${loadingProgress}%` }} />
          </div>
        </div>
      ) : null}
      <p className="font-mono text-xs uppercase leading-5 tracking-[0.12em] text-amber">
        EST. API CALLS: {String(apiCalls).padStart(2, "0")} — {withinLimit ? "WITHIN FREE LIMITS ✓" : "TOO MANY CALLS"}
      </p>
      <p className="font-mono text-xs uppercase leading-5 tracking-[0.12em] text-amber">ESTIMATED TIME: ~20 SECONDS</p>
      <p className="font-mono text-xs uppercase leading-5 tracking-[0.12em] text-amber">~100 FULL RUNS TODAY — FREE TIER ✓</p>
      {progressText ? <p className="font-mono text-xs uppercase leading-5 tracking-[0.12em] text-paper/70">{progressText}</p> : null}
    </div>
  );
}
