import type { Model } from "@/types";
import { getOpenRouterClient } from "./openrouter";
import { getOpenAIClient } from "./openai";

export const DEFAULT_MODEL = "meta-llama/llama-4-scout:free";
export const DEFAULT_OPENAI_MODEL = "gpt-4o-mini";

// Simple in-memory cache with 10-minute TTL
let cachedModels: Model[] | null = null;
let cacheTimestamp = 0;
let cachedOpenAIModels: Model[] | null = null;
let openAICacheTimestamp = 0;
const CACHE_TTL_MS = 10 * 60 * 1000;

export async function getAvailableModels(): Promise<Model[]> {
  const now = Date.now();
  if (cachedModels && now - cacheTimestamp < CACHE_TTL_MS) {
    return cachedModels;
  }

  const client = getOpenRouterClient();
  const raw = await client.fetchModels();

  cachedModels = raw.map((m) => ({
    id: m.id,
    name: m.name,
    provider: m.id.split("/")[0] ?? "unknown",
    contextLength: m.context_length,
    supportsImages: m.architecture?.modality?.includes("image") ?? false,
  }));

  cacheTimestamp = now;
  return cachedModels;
}

export async function getOpenAIModels(): Promise<Model[]> {
  const now = Date.now();
  if (cachedOpenAIModels && now - openAICacheTimestamp < CACHE_TTL_MS) {
    return cachedOpenAIModels;
  }

  const client = getOpenAIClient();
  const raw = await client.fetchModels();

  cachedOpenAIModels = raw.map((m) => ({
    id: m.id,
    name: m.name,
    provider: "openai",
    contextLength: 128000,
    supportsImages: true,
  }));

  openAICacheTimestamp = now;
  return cachedOpenAIModels;
}
