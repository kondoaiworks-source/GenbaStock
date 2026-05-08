"use client";

import Link from "next/link";
import { AlertTriangle, ChevronRight, MapPin, Plus } from "lucide-react";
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
import { computeAlerts } from "@/lib/mock/field-types";

export default function FieldProjectsPage() {
  const { projects } = useFieldMock();

  return (
    <div className="flex min-h-dvh flex-col pb-8">
      <FieldTopBar
        title="案件一覧"
        subtitle="工事件名の登録と図面のアップロード"
        backHref="/field"
      />

      <main className="flex flex-1 flex-col gap-3 p-4">
        <Button className="h-11 w-full gap-2 sm:mx-auto sm:max-w-md" asChild>
          <Link href="/field/projects/new">
            <Plus className="size-4" />
            新規案件を作成
          </Link>
        </Button>

        <div className="space-y-3">
          {projects.length === 0 ? (
            <Card>
              <CardContent className="text-muted-foreground py-10 text-center text-sm">
                案件がありません。「新規案件を作成」から始めてください。
              </CardContent>
            </Card>
          ) : (
            projects.map((p) => {
              const pa = computeAlerts([p]);
              return (
                <Link key={p.id} href={`/field/projects/${p.id}`}>
                  <Card className="active:bg-muted/50 transition-colors">
                    <CardHeader className="pb-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <CardTitle className="text-base leading-snug">
                            {p.name}
                          </CardTitle>
                          <CardDescription className="mt-1 flex items-center gap-1">
                            <MapPin className="size-3 shrink-0" />
                            <span className="truncate">
                              {p.siteAddress || "住所未入力"}
                            </span>
                          </CardDescription>
                        </div>
                        <ChevronRight className="text-muted-foreground mt-0.5 size-5 shrink-0" />
                      </div>
                    </CardHeader>
                    <CardContent className="flex flex-wrap items-center gap-2 pt-0">
                      <Badge variant="outline">
                        図面: {p.drawingFileName ? "あり" : "なし"}
                      </Badge>
                      {pa.length > 0 ? (
                        <Badge variant="warning" className="gap-1">
                          <AlertTriangle className="size-3" />
                          {pa.length} 警告
                        </Badge>
                      ) : (
                        <Badge variant="success">必須OK</Badge>
                      )}
                    </CardContent>
                  </Card>
                </Link>
              );
            })
          )}
        </div>
      </main>
    </div>
  );
}
