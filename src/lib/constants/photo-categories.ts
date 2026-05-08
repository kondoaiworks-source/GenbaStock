/** Vision API と DB の共通カテゴリ（英語スラッグ） */
export const PHOTO_CATEGORY_SLUGS = [
  "pre_construction",
  "excavation",
  "foundation",
  "column_install",
  "completion",
] as const;

export type PhotoCategorySlug = (typeof PHOTO_CATEGORY_SLUGS)[number];

/** 画面表示用ラベル（日本語） */
export const PHOTO_CATEGORY_LABELS: Record<PhotoCategorySlug, string> = {
  pre_construction: "施工前",
  excavation: "掘削",
  foundation: "基礎",
  column_install: "柱建込",
  completion: "完成",
};
