import { z } from "zod";

/** GPT の応答を緩く受け、後段で category を正規化する */
export const visionRawSchema = z.object({
  category: z.string(),
  category_confidence: z.number().min(0).max(1).optional().nullable(),
  category_reason: z.string().optional().nullable(),
  ocr: z
    .object({
      date: z.string().optional().nullable(),
      project_name: z.string().optional().nullable(),
      work_type: z.string().optional().nullable(),
      /** camelCase で返すモデル用 */
      projectName: z.string().optional().nullable(),
      workType: z.string().optional().nullable(),
    })
    .optional()
    .nullable(),
});

export type VisionRawJson = z.infer<typeof visionRawSchema>;

