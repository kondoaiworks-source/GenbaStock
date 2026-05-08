import { z } from "zod";
import { PHOTO_CATEGORY_SLUGS } from "@/lib/constants/photo-categories";

const categoryZ = z.enum(PHOTO_CATEGORY_SLUGS);

const categoryRequirementZ = z.object({
  category: categoryZ,
  minCount: z.number().int().min(0),
});

const photoCountsZ = z.object({
  pre_construction: z.number().int().min(0),
  excavation: z.number().int().min(0),
  foundation: z.number().int().min(0),
  column_install: z.number().int().min(0),
  completion: z.number().int().min(0),
});

const photoRecordOcrZ = z
  .object({
    date: z.string().nullable(),
    projectName: z.string().nullable(),
    workType: z.string().nullable(),
  })
  .nullable();

const photoRecordZ = z.object({
  id: z.string(),
  category: categoryZ,
  capturedAt: z.string(),
  ocr: photoRecordOcrZ,
  source: z.enum(["vision", "mock"]),
});

export const mockProjectSchema = z.object({
  id: z.string().min(1),
  name: z.string(),
  siteAddress: z.string(),
  drawingFileName: z.string().nullable(),
  photoCounts: photoCountsZ,
  requirements: z.array(categoryRequirementZ),
  createdAt: z.string(),
  photoRecords: z.array(photoRecordZ).optional().default([]),
});

export type MockProjectPayload = z.infer<typeof mockProjectSchema>;
