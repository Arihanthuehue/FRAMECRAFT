"use client";

import { useEffect, useState } from "react";

interface ApiKeyInputProps {
  value: string;
  onChange: (value: string) => void;
}

const RAW_ENV_KEY = process.env.NEXT_PUBLIC_GEMINI_API_KEY || "";
const ENV_KEY = RAW_ENV_KEY && RAW_ENV_KEY !== "your_api_key_here" ? RAW_ENV_KEY : "";

export function ApiKeyInput({ value, onChange }: ApiKeyInputProps) {
  const [source, setSource] = useState<"env" | "local" | "manual">("manual");

  useEffect(() => {
    if (ENV_KEY) {
      onChange(ENV_KEY);
      setSource("env");
      return;
    }

    const stored = localStorage.getItem("framecraft:gemini-api-key");
    if (stored) {
      onChange(stored);
      setSource("local");
    }
  }, [onChange]);

  function handleChange(next: string) {
    onChange(next);
    if (!ENV_KEY) {
      localStorage.setItem("framecraft:gemini-api-key", next);
      setSource("manual");
    }
  }

  return (
    <div className="border-b border-amber pb-5">
      <label className="mb-2 block font-mono text-xs uppercase tracking-[0.18em] text-amber">Gemini API Key</label>
      <input
        className="brutal-input font-mono text-sm"
        type="password"
        value={value}
        onChange={(event) => handleChange(event.target.value)}
        disabled={Boolean(ENV_KEY)}
        placeholder="Paste your free Gemini key"
      />
      <p className="mt-2 font-mono text-[11px] uppercase tracking-[0.14em] text-amber">
        {source === "env" ? "KEY LOADED FROM ENV ✓" : "API KEY STORED LOCALLY — NEVER TRANSMITTED"}
      </p>
    </div>
  );
}
