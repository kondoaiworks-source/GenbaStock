"use client";

import Link from "next/link";
import { useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  Download,
  ExternalLink,
  FileText,
  ImageIcon,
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
import { computeAlerts } from "@/lib/mock/field-types";
import type { MockProject } from "@/lib/mock/field-types";
import {
  totalPhotoCount,
  validateProjectPhotos,
} from "@/lib/validation/photo-requirements";

async function fetchPdf(
  path: "/api/pdf/photo-ledger" | "/api/pdf/completion-report",
  project: MockProject,
): Promise<Blob> {
  const res = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ project }),
  });
  if (!res.ok) {
    const err = (await res.json().catch(() => null)) as { error?: string } | null;
    throw new Error(err?.error ?? `PDF エラー (${res.status})`);
  }
  return res.blob();
}

function openBlobPreview(blob: Blob) {
  const url = URL.createObjectURL(blob);
  window.open(url, "_blank", "noopener,noreferrer");
  window.setTimeout(() => URL.revokeObjectURL(url), 120_000);
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

export default function OfficeDashboardPage() {
  const { projects } = useFieldMock();
  const [status, setStatus] = useState<string | null>(null);

  async function onPreview(
    path: "/api/pdf/photo-ledger" | "/api/pdf/completion-report",
    project: MockProject,
  ) {
    setStatus(`${project.name}: PDF を生成中…`);
    try {
      const blob = await fetchPdf(path, project);
      openBlobPreview(blob);
      setStatus(null);
    } catch (e) {
      setStatus(e instanceof Error ? e.message : "生成に失敗しました");
      window.setTimeout(() => setStatus(null), 5000);
    }
  }

  async function onDownload(
    path: "/api/pdf/photo-ledger" | "/api/pdf/completion-report",
    project: MockProject,
    filename: string,
  ) {
    setStatus(`${project.name}: PDF を生成中…`);
    try {
      const blob = await fetchPdf(path, project);
      triggerDownload(blob, filename);
      setStatus(null);
    } catch (e) {
      setStatus(e instanceof Error ? e.message : "生成に失敗しました");
      window.setTimeout(() => setStatus(null), 5000);
    }
  }

  return (
    <div className="bg-muted/30 min-h-dvh">
      <header className="border-b bg-background">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-4">
          <div className="flex items-center gap-3">
            <Button variant="outline" size="sm" asChild>
              <Link href="/">
                <ArrowLeft className="size-4" />
                トップ
              </Link>
            </Button>
            <div>
              <h1 className="text-lg font-semibold tracking-tight">
                案件管理（事務）
              </h1>
              <p className="text-muted-foreground text-sm">
                必須写真チェック · 写真台帳 / 完成報告 PDF
              </p>
            </div>
          </div>
          <Button variant="outline" size="sm" asChild>
            <Link href="/field/projects">現場アプリ（案件一覧）</Link>
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-6 py-8">
        {status ? (
          <p className="text-muted-foreground text-center text-sm">{status}</p>
        ) : null}

        {projects.length === 0 ? (
          <Card>
            <CardContent className="text-muted-foreground py-12 text-center text-sm">
              案件がありません。現場アプリから案件を作成してください。
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {projects.map((project) => {
              const { ok } = validateProjectPhotos(project);
              const alerts = computeAlerts([project]);
              const n = totalPhotoCount(project);

              return (
                <Card key={project.id} className="shadow-sm">
                  <CardHeader className="pb-2">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <CardTitle className="text-base leading-snug">
                        {project.name}
                      </CardTitle>
                      {ok ? (
                        <Badge variant="success">必須OK</Badge>
                      ) : (
                        <Badge variant="warning" className="gap-1">
                          <AlertTriangle className="size-3" />
                          不足 {alerts.length}
                        </Badge>
                      )}
                    </div>
                    <CardDescription>
                      写真 {n} 枚 · 台帳ログ {project.photoRecords.length} 件
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="flex flex-wrap gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      className="gap-2"
                      type="button"
                      onClick={() => void onPreview("/api/pdf/photo-ledger", project)}
                    >
                      <ImageIcon className="size-4" />
                      台帳プレビュー
                      <ExternalLink className="size-3 opacity-70" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="gap-2"
                      type="button"
                      onClick={() =>
                        void onPreview("/api/pdf/completion-report", project)
                      }
                    >
                      <FileText className="size-4" />
                      完成報告プレビュー
                      <ExternalLink className="size-3 opacity-70" />
                    </Button>
                    <Button
                      size="sm"
                      className="gap-2"
                      type="button"
                      onClick={() =>
                        void onDownload(
                          "/api/pdf/photo-ledger",
                          project,
                          `photo-ledger_${project.id}.pdf`,
                        )
                      }
                    >
                      <Download className="size-4" />
                      台帳PDF
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      className="gap-2"
                      type="button"
                      onClick={() =>
                        void onDownload(
                          "/api/pdf/completion-report",
                          project,
                          `completion-report_${project.id}.pdf`,
                        )
                      }
                    >
                      <Download className="size-4" />
                      報告PDF
                    </Button>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
