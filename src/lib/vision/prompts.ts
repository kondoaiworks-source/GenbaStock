import {
  PHOTO_CATEGORY_LABELS,
  PHOTO_CATEGORY_SLUGS,
} from "@/lib/constants/photo-categories";

export function buildSystemPrompt(): string {
  const list = PHOTO_CATEGORY_SLUGS.map(
    (s) => `- "${s}" (${PHOTO_CATEGORY_LABELS[s]})`,
  ).join("\n");
  return [
    "あなたは日本のフェンス施工写真を解析する専門家です。",
    "写真の内容から施工段階を1つ選び、工事用黒板に写っている文字があれば読み取ってください。",
    "",
    "次の category から厳密に1つだけ選び、キー category には次の英語スラッグのみを出力してください:",
    list,
    "",
    "黒板が見えない・判読不能な場合は ocr の各フィールドを null にしてください。",
    "日付は写真に書かれた表記を可能な限り YYYY-MM-DD に正規化。無理なら原文のまま文字列で。",
    "出力は JSON のみ。説明文やコードフェンスは禁止。",
  ].join("\n");
}

export function buildUserPrompt(): string {
  return JSON.stringify({
    task: "classify_and_ocr",
    output_keys: {
      category:
        "pre_construction | excavation | foundation | column_install | completion",
      category_confidence: "number between 0 and 1",
      category_reason: "short Japanese reason",
      ocr: {
        date: "string | null",
        project_name: "string | null",
        work_type: "string | null",
      },
    },
  });
}
