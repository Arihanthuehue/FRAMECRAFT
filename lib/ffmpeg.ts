import { FFmpeg } from "@ffmpeg/ffmpeg";
import { toBlobURL } from "@ffmpeg/util";
import type { CaptionStyle, UploadedImage } from "./types";

export interface AssembleVideoOptions {
  images: UploadedImage[];
  sequence: number[];
  captions: string[];
  duration: number;
  captionStyle: CaptionStyle;
  onProgress?: (progress: number, message: string) => void;
}

interface VideoFrameInput {
  base64: string;
  caption: string;
}

let ffmpeg: FFmpeg | null = null;
let isLoaded = false;

export async function loadFFmpeg(onProgress?: (progress: number) => void): Promise<FFmpeg> {
  if (ffmpeg && isLoaded) return ffmpeg;

  ffmpeg = new FFmpeg();

  ffmpeg.on("log", ({ message }) => {
    console.log("[FFmpeg]", message);
  });

  ffmpeg.on("progress", ({ progress }) => {
    onProgress?.(Math.round(progress * 100));
  });

  const baseURL = "https://unpkg.com/@ffmpeg/core@0.12.6/dist/umd";

  await ffmpeg.load({
    coreURL: await toBlobURL(`${baseURL}/ffmpeg-core.js`, "text/javascript"),
    wasmURL: await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, "application/wasm")
  });

  isLoaded = true;
  return ffmpeg;
}

export async function assembleVideo(images: VideoFrameInput[], durationPerImage: number, onProgress?: (progress: number) => void): Promise<Uint8Array>;
export async function assembleVideo(options: AssembleVideoOptions): Promise<string>;
export async function assembleVideo(
  input: VideoFrameInput[] | AssembleVideoOptions,
  durationPerImage?: number,
  onProgress?: (progress: number) => void
): Promise<Uint8Array | string> {
  if (Array.isArray(input)) {
    return assembleVideoData(input, durationPerImage || 3, onProgress);
  }

  const ordered = input.sequence.map((index) => input.images[index]).filter(Boolean);
  if (!ordered.length) throw new Error("NO_ORDERED_IMAGES");

  const frames = await Promise.all(
    ordered.map(async (image, index) => ({
      base64: await fileToDataURL(image.file),
      caption: input.captions[index] || ""
    }))
  );
  const data = await assembleVideoData(frames, Math.max(1.5, input.duration / ordered.length), (progress) => {
    input.onProgress?.(progress, "ASSEMBLING VIDEO WITH FFMPEG");
  });
  return createVideoURL(data);
}

async function assembleVideoData(images: VideoFrameInput[], durationPerImage: number, onProgress?: (progress: number) => void): Promise<Uint8Array> {
  try {
    const ff = await loadFFmpeg(onProgress);

    try {
      const existingFiles = await ff.listDir("/");
      for (const file of existingFiles) {
        if (!file.isDir) {
          await ff.deleteFile(file.name);
        }
      }
    } catch {
      console.log("[FFmpeg] Clean slate, no files to remove");
    }

    for (let i = 0; i < images.length; i += 1) {
      const { base64 } = images[i];
      const raw = base64.includes(",") ? base64.split(",")[1] : base64;
      const binaryString = atob(raw);
      const bytes = new Uint8Array(binaryString.length);

      for (let j = 0; j < binaryString.length; j += 1) {
        bytes[j] = binaryString.charCodeAt(j);
      }

      const filename = `img${String(i).padStart(3, "0")}.jpg`;
      await ff.writeFile(filename, bytes);
      console.log(`[FFmpeg] Wrote ${filename} (${bytes.length} bytes)`);
    }

    let concatContent = "";
    for (let i = 0; i < images.length; i += 1) {
      const filename = `img${String(i).padStart(3, "0")}.jpg`;
      concatContent += `file '${filename}'\n`;
      concatContent += `duration ${durationPerImage}\n`;
    }

    const lastFile = `img${String(images.length - 1).padStart(3, "0")}.jpg`;
    concatContent += `file '${lastFile}'\n`;

    const encoder = new TextEncoder();
    await ff.writeFile("concat.txt", encoder.encode(concatContent));
    console.log("[FFmpeg] concat.txt written:\n", concatContent);

    await ff.exec([
      "-f",
      "concat",
      "-safe",
      "0",
      "-i",
      "concat.txt",
      "-vf",
      "scale=1280:720:force_original_aspect_ratio=decrease,pad=1280:720:(ow-iw)/2:(oh-ih)/2,fps=24",
      "-c:v",
      "libx264",
      "-pix_fmt",
      "yuv420p",
      "-preset",
      "ultrafast",
      "-crf",
      "28",
      "output.mp4"
    ]);

    const data = await ff.readFile("output.mp4");
    const bytes = typeof data === "string" ? new TextEncoder().encode(data) : new Uint8Array(data);
    console.log("[FFmpeg] Output size:", bytes.length, "bytes");

    return bytes;
  } catch (error) {
    console.error("[FFmpeg] Assembly failed:", error);
    throw new Error(`FFMPEG_ERROR: ${formatUnknownError(error)}`);
  }
}

export function createVideoURL(data: Uint8Array): string {
  const buffer = data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength) as ArrayBuffer;
  const blob = new Blob([buffer], { type: "video/mp4" });
  return URL.createObjectURL(blob);
}

function fileToDataURL(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
        return;
      }
      reject(new Error("FILE_READ_FAILED"));
    };
    reader.onerror = () => reject(reader.error || new Error("FILE_READ_FAILED"));
    reader.readAsDataURL(file);
  });
}

function formatUnknownError(error: unknown) {
  if (error instanceof Error) return error.message;
  if (typeof error === "string") return error;
  try {
    return JSON.stringify(error);
  } catch {
    return "Unknown FFmpeg failure";
  }
}
