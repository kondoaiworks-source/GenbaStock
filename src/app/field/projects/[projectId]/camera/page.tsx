"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useRef, useState } from "react";
import { Camera, ImagePlus, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useFieldMock } from "@/components/field/field-mock-provider";
import { FieldTopBar } from "@/components/field/field-top-bar";
import {
  PHOTO_CATEGORY_LABELS,
  PHOTO_CATEGORY_SLUGS,
  type PhotoCategorySlug,
} from "@/lib/constants/photo-categories";

type AnalyzeSuccess = {
  ok: true;
  category: PhotoCategorySlug;
  categoryConfidence: number;
  categoryReason: string;
  ocr: {
    date: string | null;
    projectName: string | null;
    workType: string | null;
  };
};

async function analyzeOneFile(file: File): Promise<AnalyzeSuccess | null> {
  const fd = new FormData();
  fd.append("file", file);
  const res = await fetch("/api/analyze-photo", {
    method: "POST",
    body: fd,
  });
  const data: unknown = await res.json().catch(() => null);
  if (!res.ok || !data || typeof data !== "object") {
    return null;
  }
  const d = data as Record<string, unknown>;
  if (d.ok !== true || typeof d.category !== "string") {
    return null;
  }
  const category = d.category as PhotoCategorySlug;
  if (!PHOTO_CATEGORY_SLUGS.includes(category)) {
    return null;
  }
  const conf =
    typeof d.categoryConfidence === "number" ? d.categoryConfidence : 0.75;
  const reason =
    typeof d.categoryReason === "string" ? d.categoryReason : "";
  const ocrRaw = d.ocr;
  const ocr =
    ocrRaw && typeof ocrRaw === "object"
      ? {
          date:
            typeof (ocrRaw as Record<string, unknown>).date === "string"
              ? ((ocrRaw as Record<string, unknown>).date as string)
              : null,
          projectName:
            typeof (ocrRaw as Record<string, unknown>).projectName === "string"
              ? ((ocrRaw as Record<string, unknown>).projectName as string)
              : null,
          workType:
            typeof (ocrRaw as Record<string, unknown>).workType === "string"
              ? ((ocrRaw as Record<string, unknown>).workType as string)
              : null,
        }
      : { date: null, projectName: null, workType: null };
  return {
    ok: true,
    category,
    categoryConfidence: conf,
    categoryReason: reason,
    ocr,
  };
}

/** API 利用不可時のフォールバック */
function mockCategory(): PhotoCategorySlug {
  const i = Math.floor(Math.random() * PHOTO_CATEGORY_SLUGS.length);
  return PHOTO_CATEGORY_SLUGS[i]!;
}

function formatOcrPreview(r: AnalyzeSuccess): string {
  const parts: string[] = [];
  if (r.ocr.date) parts.push(`日付:${r.ocr.date}`);
  if (r.ocr.projectName) parts.push(`工事:${r.ocr.projectName}`);
  if (r.ocr.workType) parts.push(`工種:${r.ocr.workType}`);
  return parts.length ? ` · ${parts.join(" / ")}` : "";
}

export default function FieldCameraPage() {
  const params = useParams();
  const projectId = typeof params.projectId === "string" ? params.projectId : "";
  const { getProject, addPhotoWithAnalysis } = useFieldMock();
  const p = getProject(projectId);
  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleFiles(files: FileList | null) {
    if (!files?.length || !p) return;
    setBusy(true);
    try {
      const lines: string[] = [];
      let usedFallback = false;

      for (let i = 0; i < files.length; i++) {
        const file = files[i]!;
        const ai = await analyzeOneFile(file);
        if (ai) {
          addPhotoWithAnalysis(p.id, {
            category: ai.category,
            ocr: ai.ocr,
            source: "vision",
          });
          const confPct = Math.round(ai.categoryConfidence * 100);
          lines.push(
            `${PHOTO_CATEGORY_LABELS[ai.category]}（${confPct}%）${formatOcrPreview(ai)}`,
          );
        } else {
          const cat = mockCategory();
          addPhotoWithAnalysis(p.id, {
            category: cat,
            ocr: null,
            source: "mock",
          });
          usedFallback = true;
          lines.push(
            `${PHOTO_CATEGORY_LABELS[cat]}（モック分類 · API 未設定またはエラー）`,
          );
        }
      }

      const head = `${files.length} 枚を取り込みました${usedFallback ? "（一部フォールバック）" : ""}`;
      const detail = lines.map((l) => `・${l}`).join("\n");
      setToast(`${head}\n${detail}`);
      window.setTimeout(() => setToast(null), 8000);
    } finally {
      setBusy(false);
    }
  }

  if (!p) {
    return (
      <div className="flex min-h-dvh flex-col">
        <FieldTopBar title="案件が見つかりません" backHref="/field/projects" />
        <main className="flex flex-1 flex-col items-center justify-center p-6">
          <Button asChild>
            <Link href="/field/projects">案件一覧へ</Link>
          </Button>
        </main>
      </div>
    );
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <FieldTopBar
        title="写真を追加"
        subtitle={p.name}
        backHref={`/field/projects/${p.id}`}
      />

      <main className="flex flex-1 flex-col gap-4 p-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">撮影・選択</CardTitle>
            <CardDescription>
              アップロード後、サーバー経由で OpenAI Vision により施工区分の推定と黒板
              OCR を行います。API キー未設定時はモック分類にフォールバックします。
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <input
              ref={cameraRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              disabled={busy}
              onChange={(e) => {
                void handleFiles(e.target.files);
                e.target.value = "";
              }}
            />
            <input
              ref={galleryRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              disabled={busy}
              onChange={(e) => {
                void handleFiles(e.target.files);
                e.target.value = "";
              }}
            />
            <Button
              type="button"
              size="lg"
              className="h-14 w-full gap-2 text-base"
              disabled={busy}
              onClick={() => cameraRef.current?.click()}
            >
              {busy ? (
                <Loader2 className="size-5 animate-spin" />
              ) : (
                <Camera className="size-5" />
              )}
              カメラで撮影
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="lg"
              className="h-14 w-full gap-2 text-base"
              disabled={busy}
              onClick={() => galleryRef.current?.click()}
            >
              {busy ? (
                <Loader2 className="size-5 animate-spin" />
              ) : (
                <ImagePlus className="size-5" />
              )}
              写真を選ぶ（複数可）
            </Button>
          </CardContent>
        </Card>

        {toast ? (
          <div
            className="border-primary/30 bg-primary/5 text-foreground whitespace-pre-wrap rounded-xl border px-4 py-3 text-sm shadow-sm"
            role="status"
          >
            {toast}
          </div>
        ) : null}

        <p className="text-muted-foreground text-center text-xs leading-relaxed">
          `.env.local` で `GEMINI_API_KEY`（既定プロバイダ）を設定。OpenAI にする場合は
          `AI_VISION_PROVIDER=openai` と `OPENAI_API_KEY`。モデルは
          `GEMINI_VISION_MODEL` / `OPENAI_VISION_MODEL` で指定。
        </p>
      </main>
    </div>
  );
}
