"use client";

import Link from "next/link";
import {
  AlertTriangle,
  Camera,
  FolderKanban,
  ListTodo,
  Plus,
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

export default function FieldHomePage() {
  const { projects, alerts } = useFieldMock();

  return (
    <div className="flex min-h-dvh flex-col pb-8">
      <FieldTopBar
        title="現場（監督）"
        subtitle="モック · 端末内に保存（localStorage）"
        backHref="/"
        backLabel="ホームへ"
      />

      <main className="flex flex-1 flex-col gap-4 p-4">
        {alerts.length > 0 && (
          <Link href="/field/alerts">
            <div className="flex items-center justify-between rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm shadow-sm transition-opacity active:opacity-90">
              <div className="flex items-center gap-2">
                <AlertTriangle className="size-5 shrink-0 text-amber-600" />
                <div>
                  <p className="font-medium text-amber-950 dark:text-amber-50">
                    写真の不足があります
                  </p>
                  <p className="text-muted-foreground text-xs">
                    {alerts.length} 件の警告を確認
                  </p>
                </div>
              </div>
              <Badge variant="warning">{alerts.length}</Badge>
            </div>
          </Link>
        )}

        <section className="grid gap-3 sm:grid-cols-2">
          <Card className="border-primary/20 shadow-sm">
            <CardHeader className="pb-2">
              <div className="flex items-center gap-2">
                <FolderKanban className="text-primary size-5" />
                <CardTitle className="text-base">案件</CardTitle>
              </div>
              <CardDescription>登録・図面アップロード</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-muted-foreground text-2xl font-semibold tabular-nums">
                {projects.length}
                <span className="text-sm font-normal"> 件</span>
              </p>
              <Button className="w-full gap-2" asChild>
                <Link href="/field/projects">
                  案件一覧へ
                  <ListTodo className="size-4" />
                </Link>
              </Button>
            </CardContent>
          </Card>

          <Card className="shadow-sm">
            <CardHeader className="pb-2">
              <div className="flex items-center gap-2">
                <Camera className="text-primary size-5" />
                <CardTitle className="text-base">撮影</CardTitle>
              </div>
              <CardDescription>案件を選んでから追加</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-muted-foreground text-sm leading-relaxed">
                まず案件一覧で対象を開き、カメラ画面へ進んでください。
              </p>
              <Button variant="secondary" className="w-full" asChild>
                <Link href="/field/projects">案件を選ぶ</Link>
              </Button>
            </CardContent>
          </Card>
        </section>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">分類カテゴリ（AI 想定）</CardTitle>
            <CardDescription>アップロード時に自動分類されます</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="text-muted-foreground flex flex-wrap gap-2 text-xs">
              {PHOTO_CATEGORY_SLUGS.map((slug) => (
                <li
                  key={slug}
                  className="bg-muted rounded-full px-2.5 py-1 font-medium text-foreground"
                >
                  {PHOTO_CATEGORY_LABELS[slug]}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </main>

      <div className="pointer-events-none fixed inset-x-0 bottom-0 flex justify-center p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <Button
          size="lg"
          className="pointer-events-auto h-12 gap-2 rounded-full px-6 shadow-lg"
          asChild
        >
          <Link href="/field/projects/new">
            <Plus className="size-5" />
            新規案件
          </Link>
        </Button>
      </div>
    </div>
  );
}
