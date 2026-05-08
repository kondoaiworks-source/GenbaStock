"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { FileUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useFieldMock } from "@/components/field/field-mock-provider";
import { FieldTopBar } from "@/components/field/field-top-bar";

export default function NewFieldProjectPage() {
  const router = useRouter();
  const { addProject } = useFieldMock();
  const [name, setName] = useState("");
  const [siteAddress, setSiteAddress] = useState("");
  const [drawingName, setDrawingName] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function onDrawingChange(e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    setDrawingName(f ? f.name : null);
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      setError("工事件名を入力してください。");
      return;
    }
    setError(null);
    setBusy(true);
    try {
      const result = await addProject({
        name: name.trim(),
        siteAddress: siteAddress.trim(),
        drawingFileName: drawingName,
      });
      if (!result.ok) {
        setError(result.message);
        return;
      }
      router.push(`/field/projects/${result.id}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <FieldTopBar
        title="新規案件"
        subtitle="工事件名と図面（任意）を登録"
        backHref="/field/projects"
      />

      <main className="flex-1 p-4">
        <form onSubmit={onSubmit} className="mx-auto flex max-w-lg flex-col gap-6">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">基本情報</CardTitle>
              <CardDescription>
                実装後は Supabase に保存し、事務ダッシュボードと共有されます。
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="project-name">工事件名</Label>
                <Input
                  id="project-name"
                  name="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="例: ○○小学校 外周フェンス更新工事"
                  autoComplete="off"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="site-address">現場住所（任意）</Label>
                <Input
                  id="site-address"
                  name="siteAddress"
                  value={siteAddress}
                  onChange={(e) => setSiteAddress(e.target.value)}
                  placeholder="市区町村・番地など"
                  autoComplete="street-address"
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">図面</CardTitle>
              <CardDescription>
                PDF / 画像を想定。モックではファイル名のみ保持します。
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <input
                ref={fileRef}
                type="file"
                accept=".pdf,image/*"
                className="hidden"
                onChange={onDrawingChange}
              />
              <Button
                type="button"
                variant="outline"
                className="h-auto w-full flex-col gap-2 py-6"
                onClick={() => fileRef.current?.click()}
              >
                <FileUp className="size-6" />
                <span>図面を選ぶ</span>
                {drawingName ? (
                  <span className="text-muted-foreground max-w-full truncate text-xs font-normal">
                    {drawingName}
                  </span>
                ) : (
                  <span className="text-muted-foreground text-xs font-normal">
                    未選択
                  </span>
                )}
              </Button>
            </CardContent>
          </Card>

          {error ? (
            <p className="text-destructive text-center text-sm" role="alert">
              {error}
            </p>
          ) : null}

          <Button
            type="submit"
            size="lg"
            className="h-12 w-full text-base"
            disabled={busy}
          >
            {busy ? "保存中…" : "案件を保存して開く"}
          </Button>
        </form>
      </main>
    </div>
  );
}
