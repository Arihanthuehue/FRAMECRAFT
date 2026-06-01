import type { GeminiProgress, ImageAnalysis, StoryGeneration, StoryTheme, UploadedImage } from "./types";

const GEMINI_ENDPOINT =
  `https://generativelanguage.googleapis.com/v1beta/models/${process.env.NEXT_PUBLIC_GEMINI_MODEL || "gemini-3.1-flash-lite"}:generateContent`;
const TRACKED_REQUESTS = 14;
const CACHE_PREFIX = "framecraft:analysis:";
const STORY_CACHE_PREFIX = "framecraft:story:";

type ProgressCallback = (progress: GeminiProgress) => void;

export class GeminiClient {
  private readonly MIN_INTERVAL_MS = Number(process.env.NEXT_PUBLIC_GEMINI_MIN_INTERVAL_MS || 5000);
  private readonly BATCH_SIZE = Number(process.env.NEXT_PUBLIC_GEMINI_BATCH_SIZE || 3);
  private apiKey: string;
  private requestTimestamps: number[] = [];
  private lastRequestAt = 0;
  private onProgress?: ProgressCallback;

  constructor(apiKey?: string, onProgress?: ProgressCallback) {
    const envKey = process.env.NEXT_PUBLIC_GEMINI_API_KEY;
    this.apiKey = apiKey || (envKey && envKey !== "your_api_key_here" ? envKey : "") || "";
    this.onProgress = onProgress;
  }

  setApiKey(apiKey: string) {
    this.apiKey = apiKey;
  }

  estimateCalls(imageCount: number) {
    return imageCount > 0 ? imageCount + 1 : 0;
  }

  async analyzeImages(images: UploadedImage[]): Promise<ImageAnalysis[]> {
    const analysisCacheKey = await this.createAnalysisCacheKey(images);
    const cachedAnalyses = this.readJsonCache<ImageAnalysis[]>(analysisCacheKey);

    if (cachedAnalyses) {
      this.onProgress?.({ phase: "CACHED" });
      return cachedAnalyses;
    }

    const analyses: ImageAnalysis[] = [];

    for (let index = 0; index < images.length; index += this.BATCH_SIZE) {
      const batch = images.slice(index, index + this.BATCH_SIZE);
      this.onProgress?.({
        phase: "ANALYSIS",
        imageIndex: index + 1,
        imageCount: images.length
      });

      const batchResults = await this.analyzeBatch(batch, index, images.length);
      analyses.push(...batchResults);

      if (index + this.BATCH_SIZE < images.length) {
        await this.delay(this.MIN_INTERVAL_MS);
      }
    }

    this.writeJsonCache(analysisCacheKey, analyses);
    return analyses;
  }

  private async analyzeBatch(batch: UploadedImage[], startIndex: number, imageCount: number): Promise<ImageAnalysis[]> {
    const preparedImages = await Promise.all(batch.map((image) => this.prepareImage(image)));
    const prompt = `Analyze each of the ${batch.length} images in order. Return ONLY a raw JSON array, no markdown, no backticks: [{ "description": string, "mood": string, "key_subjects": string[], "suggested_caption": string }]`;
    const parts: Array<Record<string, unknown>> = preparedImages.map((prepared) => ({
      inline_data: {
        mime_type: prepared.mimeType,
        data: prepared.base64.replace(/^data:image\/\w+;base64,/, "")
      }
    }));

    parts.push({ text: prompt });
    this.onProgress?.({ phase: "ANALYSIS", imageIndex: startIndex + 1, imageCount });
    const result = await this.generateJsonFromParts<ImageAnalysis[]>(parts);
    return result.slice(0, batch.length);
  }

  async generateStory(
    analyses: ImageAnalysis[],
    images: UploadedImage[],
    theme: StoryTheme,
    customTheme: string
  ): Promise<StoryGeneration> {
    const chosenTheme = theme === "CUSTOM" ? customTheme || "CUSTOM" : theme;
    const storyCacheKey = await this.createStoryCacheKey(images, chosenTheme);
    const cachedStory = this.readJsonCache<StoryGeneration>(storyCacheKey);

    if (cachedStory) {
      this.onProgress?.({ phase: "CACHED" });
      return cachedStory;
    }

    const compactDescriptions = analyses.map((analysis, index) => ({
      original_index: index,
      user_tags: images[index]?.tag || "",
      description: analysis.description,
      mood: analysis.mood,
      subjects: analysis.key_subjects
    }));
    const prompt = `You are a video storytelling AI. Given these image descriptions in order: ${JSON.stringify(
      compactDescriptions
    )}. Theme: ${chosenTheme}. Generate: 1) A logical sequence order (array of original indices), 2) A coherent narrative script (2-3 sentences per image), 3) Final captions (max 8 words each). Return ONLY valid JSON: { 'sequence': number[], 'narration': string[], 'captions': string[] }`;

    this.onProgress?.({ phase: "STORY" });
    const story = await this.generateJson<StoryGeneration>(prompt);
    this.writeJsonCache(storyCacheKey, story);
    return story;
  }

  private async generateJson<T>(prompt: string, base64?: string, mimeType = "image/jpeg", jsonRetry = 0): Promise<T> {
    const parts: Array<Record<string, unknown>> = [];
    if (base64) {
      parts.push({
        inline_data: {
          mime_type: mimeType,
          data: base64.replace(/^data:image\/\w+;base64,/, "")
        }
      });
    }
    parts.push({ text: prompt });

    try {
      return await this.callGemini<T>(parts);
    } catch (error) {
      if (error instanceof SyntaxError && jsonRetry < 1) {
        return this.generateJson<T>(`${prompt}\nReturn ONLY raw JSON, no markdown, no backticks.`, base64, mimeType, jsonRetry + 1);
      }
      throw error;
    }
  }

  private async generateJsonFromParts<T>(parts: Array<Record<string, unknown>>): Promise<T> {
    try {
      return await this.callGemini<T>(parts);
    } catch (error) {
      if (error instanceof SyntaxError) {
        return this.callGemini<T>([
          ...parts,
          { text: "Return ONLY raw JSON, no markdown, no backticks." }
        ]);
      }
      throw error;
    }
  }

  private async callGemini<T>(parts: Array<Record<string, unknown>>, retry = 0): Promise<T> {
    if (!this.apiKey) {
      throw new Error("MISSING_GEMINI_API_KEY");
    }

    await this.waitForRateLimit();

    const response = await fetch(`${GEMINI_ENDPOINT}?key=${this.apiKey}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts }],
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 1024
        }
      })
    });

    this.recordRequest();

    if (response.status === 429 && retry < 2) {
      const waitSeconds = retry === 0 ? 8 : 30;
      this.onProgress?.({ phase: "RATE_LIMIT", waitSeconds });
      await this.delay(waitSeconds * 1000);
      return this.callGemini<T>(parts, retry + 1);
    }

    if (!response.ok) {
      const err = await response.json();
      console.error("Gemini error:", err);
      throw new Error(`GEMINI_ERROR_${response.status}: ${err?.error?.message}`);
    }

    const data = await response.json();
    const text = data.candidates[0].content.parts[0].text;
    if (!text) throw new Error("GEMINI_EMPTY_RESPONSE");

    return this.parseJson<T>(text);
  }

  private async waitForRateLimit() {
    const now = Date.now();
    const sinceLast = now - this.lastRequestAt;
    if (this.lastRequestAt && sinceLast < this.MIN_INTERVAL_MS) {
      await this.delay(this.MIN_INTERVAL_MS - sinceLast);
    }

    const oneMinuteAgo = Date.now() - 60000;
    this.requestTimestamps = this.requestTimestamps.filter((timestamp) => timestamp > oneMinuteAgo);
    if (this.requestTimestamps.length >= TRACKED_REQUESTS) {
      const oldest = this.requestTimestamps[0];
      const wait = Math.max(0, 60000 - (Date.now() - oldest));
      this.onProgress?.({ phase: "RATE_QUEUE", waitSeconds: Math.ceil(wait / 1000) });
      await this.delay(wait);
    }
  }

  private recordRequest() {
    this.lastRequestAt = Date.now();
    this.requestTimestamps.push(this.lastRequestAt);
    this.requestTimestamps = this.requestTimestamps.slice(-TRACKED_REQUESTS);
  }

  private async prepareImage(image: UploadedImage) {
    const dataUrl = await compressImage(image.file);
    const base64 = dataUrl.split(",")[1] || "";
    const hash = await hashText(base64);
    return { base64, hash, mimeType: "image/jpeg" };
  }

  private parseJson<T>(raw: string): T {
    const clean = raw
      .trim()
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/```$/i, "")
      .trim();
    return JSON.parse(clean) as T;
  }

  private readJsonCache<T>(key: string): T | null {
    if (typeof sessionStorage === "undefined") return null;
    const cached = sessionStorage.getItem(key);
    return cached ? (JSON.parse(cached) as T) : null;
  }

  private writeJsonCache<T>(key: string, value: T) {
    if (typeof sessionStorage === "undefined") return;
    sessionStorage.setItem(key, JSON.stringify(value));
  }

  private async createAnalysisCacheKey(images: UploadedImage[]) {
    return `${CACHE_PREFIX}${await hashText(createImageSignature(images))}`;
  }

  private async createStoryCacheKey(images: UploadedImage[], theme: string) {
    const tags = images.map((image) => image.tag || "").join("|");
    return `${STORY_CACHE_PREFIX}${await hashText(`${createImageSignature(images)}|${theme}|${tags}`)}`;
  }

  private delay(ms: number) {
    return new Promise((resolve) => window.setTimeout(resolve, ms));
  }
}

export async function compressImage(file: File, maxSize = 480, quality = 0.55): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext("2d");
  if (!context) throw new Error("CANVAS_UNAVAILABLE");
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL("image/jpeg", quality);
}

function createImageSignature(images: UploadedImage[]) {
  return images.map((image) => `${image.file.name}:${image.file.size}`).join("|");
}

export async function hashText(value: string): Promise<string> {
  const encoded = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", encoded);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}
