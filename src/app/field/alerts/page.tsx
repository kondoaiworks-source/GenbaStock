"use client";

import Link from "next/link";
import { AlertTriangle, ChevronRight } from "lucide-react";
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
import { PHOTO_CATEGORY_LABELS } from "@/lib/constants/photo-categories";

export default function FieldAlertsPage() {
  const { alerts } = useFieldMock();

  return (
    <div className="flex min-h-dvh flex-col">
      <FieldTopBar
        title="アラート"
        subtitle="必須写真の不足"
        backHref="/field"
      />

      <main className="flex flex-1 flex-col gap-3 p-4">
        {alerts.length === 0 ? (
          <Card className="border-emerald-500/40 bg-emerald-500/5">
            <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
              <Badge variant="success" className="text-sm">
                すべて満たしています
              </Badge>
              <p className="text-muted-foreground max-w-sm text-sm leading-relaxed">
                必須カテゴリに不足はありません。新しい写真を追加すると、ここに表示されます。
              </p>
              <Button variant="outline" asChild>
                <Link href="/field/projects">案件一覧へ</Link>
              </Button>
            </CardContent>
          </Card>
        ) : (
          <>
            <p className="text-muted-foreground px-1 text-sm">
              {alerts.length} 件の警告。案件を開いて写真を追加してください。
            </p>
            {alerts.map((a) => (
              <Link key={`${a.projectId}-${a.category}-${a.missing}`} href={`/field/projects/${a.projectId}/camera`}>
                <Card className="active:bg-muted/40 transition-colors">
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex min-w-0 items-start gap-2">
                        <AlertTriangle className="mt-0.5 size-5 shrink-0 text-amber-600" />
                        <div className="min-w-0">
                          <CardTitle className="text-base leading-snug">
                            {a.message}
                          </CardTitle>
                          <CardDescription className="mt-1 truncate">
                            {a.projectName} ·{" "}
                            {PHOTO_CATEGORY_LABELS[a.category]}
                          </CardDescription>
                        </div>
                      </div>
                      <ChevronRight className="text-muted-foreground size-5 shrink-0" />
                    </div>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <p className="text-muted-foreground text-xs">
                      タップでカメラ画面へ
                    </p>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </>
        )}
      </main>
    </div>
  );
}
