import { VisionConfigError } from "@/lib/vision/types";

/** どの Vision API を使うか */
export type VisionProviderId = "gemini" | "openai";

/**
 * 環境変数 `AI_VISION_PROVIDER` で明示（gemini | openai）。
 * 未指定時: GEMINI_API_KEY があれば gemini、なければ OPENAI_API_KEY があれば openai、どちらもなければ gemini（キー不足は後段でエラー）。
 */
export function resolveVisionProvider(): VisionProviderId {
  const explicit = process.env.AI_VISION_PROVIDER?.trim().toLowerCase();
  if (explicit === "openai") return "openai";
  if (explicit === "gemini") return "gemini";
  if (process.env.GEMINI_API_KEY?.trim()) return "gemini";
  if (process.env.OPENAI_API_KEY?.trim()) return "openai";
  return "gemini";
}

export function assertProviderHasApiKey(provider: VisionProviderId): void {
  if (provider === "gemini") {
    if (!process.env.GEMINI_API_KEY?.trim()) {
      throw new VisionConfigError(
        "GEMINI_API_KEY が設定されていません。.env に追加するか、AI_VISION_PROVIDER=openai と OPENAI_API_KEY を設定してください。",
      );
    }
    return;
  }
  if (!process.env.OPENAI_API_KEY?.trim()) {
    throw new VisionConfigError(
      "OPENAI_API_KEY が設定されていません。AI_VISION_PROVIDER=gemini と GEMINI_API_KEY を設定してください。",
    );
  }
}
