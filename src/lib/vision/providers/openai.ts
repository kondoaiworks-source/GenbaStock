import OpenAI from "openai";
import { buildSystemPrompt, buildUserPrompt } from "@/lib/vision/prompts";
import { parseVisionJsonText } from "@/lib/vision/parse-response";
import type { PhotoAnalysisResult } from "@/lib/vision/types";

export async function analyzeWithOpenAI(options: {
  base64: string;
  mimeType: string;
}): Promise<PhotoAnalysisResult> {
  const apiKey = process.env.OPENAI_API_KEY!.trim();
  const model =
    process.env.OPENAI_VISION_MODEL?.trim() || "gpt-4o";

  const client = new OpenAI({ apiKey });
  const dataUrl = `data:${options.mimeType};base64,${options.base64}`;

  const completion = await client.chat.completions.create({
    model,
    temperature: 0.2,
    max_tokens: 800,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: buildSystemPrompt() },
      {
        role: "user",
        content: [
          { type: "text", text: buildUserPrompt() },
          {
            type: "image_url",
            image_url: { url: dataUrl, detail: "high" },
          },
        ],
      },
    ],
  });

  const rawText = completion.choices[0]?.message?.content;
  if (!rawText) {
    throw new Error("モデルから応答がありませんでした");
  }

  return parseVisionJsonText(rawText);
}
