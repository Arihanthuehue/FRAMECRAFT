export type StoryTheme = "DOCUMENTARY" | "JOURNEY" | "PRODUCT" | "MEMORY" | "CUSTOM";
export type CaptionStyle = "MINIMAL" | "CINEMATIC" | "OFF";
export type AgentStatus = "idle" | "active" | "done" | "error";

export interface UploadedImage {
  id: string;
  file: File;
  url: string;
  tag: string;
  compressedBase64?: string;
  hash?: string;
}

export interface ImageAnalysis {
  description: string;
  mood: string;
  key_subjects: string[];
  suggested_caption: string;
}

export interface StoryGeneration {
  sequence: number[];
  narration: string[];
  captions: string[];
}

export interface GeneratedVideo {
  videoUrl: string;
  script: string[];
  captions: string[];
  sequence: number[];
}

export interface StudioConfig {
  theme: StoryTheme;
  customTheme: string;
  duration: number;
  captionStyle: CaptionStyle;
}

export interface PipelineStep {
  label: string;
  status: AgentStatus;
  eta?: string;
}

export interface GeminiProgress {
  phase: string;
  imageIndex?: number;
  imageCount?: number;
  waitSeconds?: number;
}
