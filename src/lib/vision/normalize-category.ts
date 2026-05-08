import {
  PHOTO_CATEGORY_LABELS,
  PHOTO_CATEGORY_SLUGS,
  type PhotoCategorySlug,
} from "@/lib/constants/photo-categories";

const SLUG_SET = new Set<string>(PHOTO_CATEGORY_SLUGS);

/** 英語スラッグまたは日本語ラベルから正規化 */
export function normalizePhotoCategory(raw: string): PhotoCategorySlug | null {
  const t = raw.trim();
  if (!t) return null;
  const lower = t.toLowerCase().replace(/\s+/g, "_");
  if (SLUG_SET.has(lower)) return lower as PhotoCategorySlug;
  if (SLUG_SET.has(t)) return t as PhotoCategorySlug;
  for (const slug of PHOTO_CATEGORY_SLUGS) {
    if (PHOTO_CATEGORY_LABELS[slug] === t) return slug;
  }
  return null;
}
