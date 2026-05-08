import { NextResponse } from "next/server";
import {
  analyzeConstructionPhoto,
  VisionConfigError,
} from "@/lib/vision/analyze-image";
import { getVisionProviderDebugInfo } from "@/lib/vision/providers/registry";

export const maxDuration = 60;

const ALLOWED_MIME = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

const MAX_BYTES = 12 * 1024 * 1024;

export async function POST(req: Request) {
  try {
    const ct = req.headers.get("content-type") ?? "";
    if (!ct.includes("multipart/form-data")) {
      return NextResponse.json(
        { error: "multipart/form-data で file を送信してください" },
        { status: 400 },
      );
    }

    const form = await req.formData();
    const file = form.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "file フィールドが必要です" },
        { status: 400 },
      );
    }

    if (file.size === 0) {
      return NextResponse.json({ error: "空のファイルです" }, { status: 400 });
    }

    if (file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: "ファイルサイズが大きすぎます（最大 12MB）" },
        { status: 413 },
      );
    }

    const mimeType = file.type || "image/jpeg";
    if (!ALLOWED_MIME.has(mimeType)) {
      return NextResponse.json(
        {
          error:
            "未対応の画像形式です。JPEG / PNG / WebP / GIF のみ対応しています",
        },
        { status: 415 },
      );
    }

    const buf = Buffer.from(await file.arrayBuffer());
    const base64 = buf.toString("base64");

    const result = await analyzeConstructionPhoto({
      base64,
      mimeType,
    });

    return NextResponse.json({
      ok: true,
      provider: getVisionProviderDebugInfo().provider,
      ...result,
    });
  } catch (e) {
    if (e instanceof VisionConfigError) {
      return NextResponse.json(
        { ok: false, error: e.message, code: "missing_api_key" },
        { status: 503 },
      );
    }

    const message = e instanceof Error ? e.message : "解析に失敗しました";
    return NextResponse.json(
      { ok: false, error: message, code: "vision_error" },
      { status: 502 },
    );
  }
}
