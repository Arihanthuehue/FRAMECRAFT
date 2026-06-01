"use client";

import type { CaptionStyle, StoryTheme, StudioConfig } from "@/lib/types";

interface ConfigPanelProps {
  config: StudioConfig;
  onChange: (config: StudioConfig) => void;
}

const themes: StoryTheme[] = ["DOCUMENTARY", "JOURNEY", "PRODUCT", "MEMORY", "CUSTOM"];
const captionStyles: CaptionStyle[] = ["MINIMAL", "CINEMATIC", "OFF"];

export function ConfigPanel({ config, onChange }: ConfigPanelProps) {
  return (
    <div className="space-y-7">
      <div>
        <label className="mb-3 block font-mono text-xs uppercase tracking-[0.18em] text-amber">Story Theme</label>
        <div className="grid grid-cols-2 border border-amber md:grid-cols-5">
          {themes.map((theme) => (
            <button
              key={theme}
              type="button"
              onClick={() => onChange({ ...config, theme })}
              className={`border-r border-amber px-3 py-3 font-mono text-xs uppercase tracking-[0.12em] last:border-r-0 ${
                config.theme === theme ? "bg-amber text-ink" : "bg-ink text-paper"
              }`}
            >
              {theme}
            </button>
          ))}
        </div>
        {config.theme === "CUSTOM" ? (
          <input
            className="brutal-input mt-3 font-mono text-sm"
            placeholder="Describe your story direction..."
            value={config.customTheme}
            onChange={(event) => onChange({ ...config, customTheme: event.target.value })}
          />
        ) : null}
      </div>
      <div>
        <div className="mb-3 flex justify-between font-mono text-xs uppercase tracking-[0.18em] text-amber">
          <label>Video Duration</label>
          <span>{config.duration}s</span>
        </div>
        <input
          className="range-amber"
          type="range"
          min={15}
          max={120}
          value={config.duration}
          onChange={(event) => onChange({ ...config, duration: Number(event.target.value) })}
        />
      </div>
      <div>
        <label className="mb-3 block font-mono text-xs uppercase tracking-[0.18em] text-amber">Caption Style</label>
        <div className="grid grid-cols-3 border border-amber">
          {captionStyles.map((style) => (
            <button
              key={style}
              type="button"
              onClick={() => onChange({ ...config, captionStyle: style })}
              className={`border-r border-amber px-3 py-3 font-mono text-xs uppercase tracking-[0.12em] last:border-r-0 ${
                config.captionStyle === style ? "bg-amber text-ink" : "bg-ink text-paper"
              }`}
            >
              {style}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
