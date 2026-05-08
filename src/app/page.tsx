import Link from "next/link";
import { ArrowRight, Camera, ClipboardList } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function HomePage() {
  return (
    <div className="flex min-h-dvh flex-col bg-gradient-to-b from-background to-muted/40">
      <header className="border-b bg-background/80 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
          <div className="flex items-center gap-2">
            <div className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <ClipboardList className="size-5" />
            </div>
            <div>
              <p className="text-sm font-semibold leading-none">
                フェンス施工 写真台帳
              </p>
              <p className="text-muted-foreground mt-1 text-xs">
                現場撮影 → AI整理 → PDF提出
              </p>
            </div>
          </div>
          <Button variant="outline" size="sm" asChild>
            <Link href="/office">事務（PC）</Link>
          </Button>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-4 py-10">
        <section className="space-y-3">
          <h1 className="text-2xl font-bold tracking-tight md:text-3xl">
            書類作成の残業をゼロへ
          </h1>
          <p className="text-muted-foreground max-w-2xl text-sm leading-relaxed md:text-base">
            現場では撮影に集中し、AIが施工段階の分類・黒板OCR・不足チェックを行います。
            事務では写真台帳と完成報告書PDFを確認・ダウンロードできます。
          </p>
        </section>

        <div className="grid gap-4 md:grid-cols-2">
          <Card className="border-primary/20 shadow-sm">
            <CardHeader className="pb-3">
              <div className="flex items-center gap-2">
                <Camera className="text-primary size-5" />
                <CardTitle className="text-lg">現場監督（スマホ）</CardTitle>
              </div>
              <CardDescription>
                案件登録・図面アップロード・撮影とアップロード
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <ul className="text-muted-foreground list-inside list-disc space-y-1 text-sm">
                <li>工事件名・図面の登録</li>
                <li>カメラ／ギャラリーから写真を追加</li>
                <li>必須カテゴリ不足のアラート</li>
              </ul>
              <Button className="w-full gap-2" asChild>
                <Link href="/field">
                  現場画面を開く
                  <ArrowRight className="size-4" />
                </Link>
              </Button>
            </CardContent>
          </Card>

          <Card className="shadow-sm">
            <CardHeader className="pb-3">
              <div className="flex items-center gap-2">
                <ClipboardList className="text-primary size-5" />
                <CardTitle className="text-lg">事務員（PC）</CardTitle>
              </div>
              <CardDescription>ダッシュボード・台帳プレビュー・PDF出力</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <ul className="text-muted-foreground list-inside list-disc space-y-1 text-sm">
                <li>案件一覧と進捗の把握</li>
                <li>写真台帳・完成報告の最終確認</li>
                <li>PDFダウンロード</li>
              </ul>
              <Button variant="secondary" className="w-full gap-2" asChild>
                <Link href="/office">
                  事務画面を開く
                  <ArrowRight className="size-4" />
                </Link>
              </Button>
            </CardContent>
          </Card>
        </div>

        <p className="text-muted-foreground text-center text-xs">
          ステップ1: Next.js + Tailwind + shadcn/ui 初期構成
          <br />
          ステップ2以降で Supabase・Vision API・PDF を接続します。
        </p>
      </main>
    </div>
  );
}
