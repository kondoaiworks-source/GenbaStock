import { GoogleGenerativeAI } from "@google/generative-ai";
import { buildSystemPrompt, buildUserPrompt } from "@/lib/vision/prompts";
import { parseVisionJsonText } from "@/lib/vision/parse-response";
import type { PhotoAnalysisResult } from "@/lib/vision/types";

export async function analyzeWithGemini(options: {
  base64: string;
  mimeType: string;
}): Promise<PhotoAnalysisResult> {
  const apiKey = process.env.GEMINI_API_KEY!.trim();
  const modelName =
    process.env.GEMINI_VISION_MODEL?.trim() || "gemini-2.0-flash";

  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({
    model: modelName,
    systemInstruction: buildSystemPrompt(),
    generationConfig: {
      temperature: 0.2,
      maxOutputTokens: 1024,
      responseMimeType: "application/json",
    },
  });

  const result = await model.generateContent([
    { text: buildUserPrompt() },
    {
      inlineData: {
        mimeType: options.mimeType,
        data: options.base64,
      },
    },
  ]);

  const rawText = result.response.text();
  if (!rawText) {
    throw new Error("モデルから応答がありませんでした");
  }

  return parseVisionJsonText(rawText);
}
