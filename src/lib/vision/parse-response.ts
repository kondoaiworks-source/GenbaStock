import { normalizePhotoCategory } from "@/lib/vision/normalize-category";
import {
  type VisionRawJson,
  visionRawSchema,
} from "@/lib/vision/schema";
import type { PhotoAnalysisResult } from "@/lib/vision/types";

export function stripJsonFence(text: string): string {
  return text
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
}

export function pickOcr(o: VisionRawJson["ocr"]): PhotoAnalysisResult["ocr"] {
  if (!o || typeof o !== "object") {
    return { date: null, projectName: null, workType: null };
  }
  const date = o.date ?? null;
  const projectName = o.project_name ?? o.projectName ?? null;
  const workType = o.work_type ?? o.workType ?? null;
  return {
    date: date && String(date).trim() !== "" ? String(date).trim() : null,
    projectName:
      projectName && String(projectName).trim() !== ""
        ? String(projectName).trim()
        : null,
    workType:
      workType && String(workType).trim() !== ""
        ? String(workType).trim()
        : null,
  };
}

/** モデルが返した JSON 文字列から結果へ（OpenAI / Gemini 共通） */
export function parseVisionJsonText(rawText: string): PhotoAnalysisResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(stripJsonFence(rawText));
  } catch {
    throw new Error("モデル応答の JSON 解析に失敗しました");
  }

  const decoded = visionRawSchema.safeParse(parsed);
  if (!decoded.success) {
    throw new Error("モデル応答の形式が不正です");
  }

  const normalized = normalizePhotoCategory(decoded.data.category);
  if (!normalized) {
    throw new Error(`不明な category です: ${decoded.data.category}`);
  }

  const conf =
    typeof decoded.data.category_confidence === "number"
      ? decoded.data.category_confidence
      : 0.75;
  const reason =
    typeof decoded.data.category_reason === "string"
      ? decoded.data.category_reason
      : "";

  return {
    category: normalized,
    categoryConfidence: conf,
    categoryReason: reason,
    ocr: pickOcr(decoded.data.ocr),
  };
}
