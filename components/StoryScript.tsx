"use client";

interface StoryScriptProps {
  script: string[];
  captions: string[];
  duration: number;
}

export function StoryScript({ script, captions, duration }: StoryScriptProps) {
  if (!script.length && !captions.length) return null;
  const perCaption = captions.length ? duration / captions.length : duration;

  return (
    <div className="space-y-8">
      <section>
        <h3 className="mb-3 font-display text-4xl tracking-[0.08em]">STORY SCRIPT</h3>
        <div className="border-l border-amber pl-4 font-mono text-sm leading-7 text-paper/80">
          {script.map((line, index) => (
            <p key={`${line}-${index}`} className="mb-4 last:mb-0">
              {line}
            </p>
          ))}
        </div>
      </section>
      <section>
        <h3 className="mb-3 font-display text-4xl tracking-[0.08em]">CAPTION TIMELINE</h3>
        <ol className="border border-amber">
          {captions.map((caption, index) => (
            <li key={`${caption}-${index}`} className="grid grid-cols-[92px_1fr] border-b border-amber p-3 font-mono text-xs uppercase tracking-[0.12em] last:border-b-0">
              <span className="text-amber">{formatTime(index * perCaption)}</span>
              <span>{caption}</span>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}

function formatTime(seconds: number) {
  const rounded = Math.round(seconds);
  return `00:${String(rounded).padStart(2, "0")}`;
}
