import type { PhotoCategorySlug } from "@/lib/constants/photo-categories";

export type PhotoAnalysisResult = {
  category: PhotoCategorySlug;
  categoryConfidence: number;
  categoryReason: string;
  ocr: {
    date: string | null;
    projectName: string | null;
    workType: string | null;
  };
};

export class VisionConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "VisionConfigError";
  }
}
