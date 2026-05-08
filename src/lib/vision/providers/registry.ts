import {
  assertProviderHasApiKey,
  resolveVisionProvider,
} from "@/lib/vision/config";
import { analyzeWithGemini } from "@/lib/vision/providers/gemini";
import { analyzeWithOpenAI } from "@/lib/vision/providers/openai";
import type { PhotoAnalysisResult } from "@/lib/vision/types";

export { VisionConfigError } from "@/lib/vision/types";

export type { PhotoAnalysisResult } from "@/lib/vision/types";

export async function analyzeConstructionPhoto(options: {
  base64: string;
  mimeType: string;
}): Promise<PhotoAnalysisResult> {
  const provider = resolveVisionProvider();
  assertProviderHasApiKey(provider);

  if (provider === "gemini") {
    return analyzeWithGemini(options);
  }
  return analyzeWithOpenAI(options);
}

/** 設定の診断用（API 応答に含めない運用でも可） */
export function getVisionProviderDebugInfo(): {
  provider: ReturnType<typeof resolveVisionProvider>;
} {
  return { provider: resolveVisionProvider() };
}
