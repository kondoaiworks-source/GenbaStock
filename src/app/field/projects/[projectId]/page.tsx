"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useRef } from "react";
import {
  AlertTriangle,
  Camera,
  FileUp,
  MapPin,
  ListChecks,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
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
} from "@/lib/constants/photo-categories";
import { computeAlerts } from "@/lib/mock/field-types";

export default function FieldProjectDetailPage() {
  const params = useParams();
  const projectId = typeof params.projectId === "string" ? params.projectId : "";
  const { getProject, setProjectDrawing } = useFieldMock();
  const p = getProject(projectId);
  const fileRef = useRef<HTMLInputElement>(null);

  if (!p) {
    return (
      <div className="flex min-h-dvh flex-col">
        <FieldTopBar title="案件が見つかりません" backHref="/field/projects" />
        <main className="flex flex-1 flex-col items-center justify-center gap-4 p-6">
          <p className="text-muted-foreground text-center text-sm">
            URL が無効か、データが消えています。
          </p>
          <Button asChild>
            <Link href="/field/projects">案件一覧へ</Link>
          </Button>
        </main>
      </div>
    );
  }

  const alerts = computeAlerts([p]);
  const alertCategories = new Set(alerts.map((a) => a.category));

  return (
    <div className="flex min-h-dvh flex-col pb-28">
      <FieldTopBar
        title={p.name}
        subtitle="案件メニュー"
        backHref="/field/projects"
      />

      <main className="flex flex-1 flex-col gap-4 p-4">
        {alerts.length > 0 && (
          <Link href="/field/alerts">
            <div className="flex items-start gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-3 text-sm">
              <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-600" />
              <div>
                <p className="font-medium text-amber-950 dark:text-amber-50">
                  必須写真に不足があります
                </p>
                <p className="text-muted-foreground text-xs">
                  {alerts.length} 件 · アラート画面で確認
                </p>
              </div>
            </div>
          </Link>
        )}

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">現場情報</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div className="text-muted-foreground flex items-start gap-2">
              <MapPin className="mt-0.5 size-4 shrink-0" />
              <span>{p.siteAddress || "住所未入力"}</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={p.drawingFileName ? "success" : "outline"}>
                図面: {p.drawingFileName ?? "未登録"}
              </Badge>
            </div>
            <input
              ref={fileRef}
              type="file"
              accept=".pdf,image/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                setProjectDrawing(p.id, f ? f.name : p.drawingFileName);
                e.target.value = "";
              }}
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="gap-2"
              onClick={() => fileRef.current?.click()}
            >
              <FileUp className="size-4" />
              図面を差し替え
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center gap-2">
              <ListChecks className="text-primary size-5" />
              <CardTitle className="text-base">必須カテゴリの状況</CardTitle>
            </div>
            <CardDescription>
              各 {PHOTO_CATEGORY_SLUGS.length} 区分について最低 1 枚想定
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {p.requirements.map((req) => {
              const n = p.photoCounts[req.category] ?? 0;
              const ok = n >= req.minCount;
              return (
                <div
                  key={req.category}
                  className="flex items-center justify-between rounded-lg border bg-card px-3 py-2 text-sm"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    {!ok && (
                      <AlertTriangle className="size-4 shrink-0 text-amber-600" />
                    )}
                    <span className="truncate">
                      {PHOTO_CATEGORY_LABELS[req.category]}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-muted-foreground tabular-nums">
                      {n}/{req.minCount}
                    </span>
                    {!ok ? (
                      <Badge variant="warning">不足</Badge>
                    ) : (
                      <Badge variant="success">OK</Badge>
                    )}
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>

        {alertCategories.size > 0 && (
          <p className="text-muted-foreground px-1 text-xs leading-relaxed">
            不足がある区分:{" "}
            {[...alertCategories]
              .map((c) => PHOTO_CATEGORY_LABELS[c])
              .join("、")}
          </p>
        )}
      </main>

      <div className="bg-background/95 fixed inset-x-0 bottom-0 border-t p-4 pb-[max(1rem,env(safe-area-inset-bottom))] backdrop-blur">
        <Button className="h-12 w-full gap-2 text-base" size="lg" asChild>
          <Link href={`/field/projects/${p.id}/camera`}>
            <Camera className="size-5" />
            写真を追加（カメラ）
          </Link>
        </Button>
      </div>
    </div>
  );
}
