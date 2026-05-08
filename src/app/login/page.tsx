"use client";

import { useMemo, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

export default function LoginPage() {
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);
  const router = useRouter();
  const search = useSearchParams();
  const nextPath = search.get("next") || "/field";

  const [mode, setMode] = useState<"login" | "signup">("login");
  const [method, setMethod] = useState<"password" | "magic_link">("password");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!supabase) {
      setError(
        "Supabase 環境変数が未設定です。/setup を確認して NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY を設定してください。",
      );
      return;
    }
    setBusy(true);
    setError(null);
    setInfo(null);
    try {
      if (mode === "login") {
        if (method === "magic_link") {
          const { error } = await supabase.auth.signInWithOtp({
            email: email.trim(),
            options: {
              // ローカル開発の想定。必要なら環境変数で差し替え
              emailRedirectTo: `${window.location.origin}${nextPath}`,
            },
          });
          if (error) throw error;
          setInfo("メールにログインリンクを送信しました。メールを開いて続行してください。");
          return;
        } else {
          const { error } = await supabase.auth.signInWithPassword({
            email: email.trim(),
            password,
          });
          if (error) throw error;
        }
      } else {
        const { error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
        });
        if (error) throw error;
        setInfo(
          "登録しました。メール確認が有効な場合は確認メールを開いた後にログインしてください。",
        );
      }

      router.replace(nextPath);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "認証に失敗しました");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-dvh items-center justify-center bg-gradient-to-b from-background to-muted/30 px-4 py-10">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-lg">ログイン</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {!supabase ? (
            <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-sm">
              Supabase 接続情報が未設定です。先に <Link className="underline" href="/setup">/setup</Link>{" "}
              を確認してください。
            </div>
          ) : null}
          <div className="flex gap-2">
            <Button
              type="button"
              variant={mode === "login" ? "default" : "outline"}
              className="flex-1"
              onClick={() => setMode("login")}
            >
              ログイン
            </Button>
            <Button
              type="button"
              variant={mode === "signup" ? "default" : "outline"}
              className="flex-1"
              onClick={() => setMode("signup")}
            >
              新規登録
            </Button>
          </div>

          <form onSubmit={onSubmit} className="space-y-4">
            {mode === "login" ? (
              <div className="grid grid-cols-2 gap-2">
                <Button
                  type="button"
                  variant={method === "password" ? "default" : "outline"}
                  onClick={() => setMethod("password")}
                >
                  パスワード
                </Button>
                <Button
                  type="button"
                  variant={method === "magic_link" ? "default" : "outline"}
                  onClick={() => setMethod("magic_link")}
                >
                  メールリンク
                </Button>
              </div>
            ) : null}
            <div className="space-y-2">
              <Label htmlFor="email">メールアドレス</Label>
              <Input
                id="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                type="email"
                autoComplete="email"
                required
              />
            </div>
            {mode === "signup" || method === "password" ? (
              <div className="space-y-2">
                <Label htmlFor="password">パスワード</Label>
                <Input
                  id="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  type="password"
                  autoComplete={
                    mode === "login" ? "current-password" : "new-password"
                  }
                  required
                />
              </div>
            ) : null}

            {info ? (
              <p className="text-muted-foreground text-sm" role="status">
                {info}
              </p>
            ) : null}
            {error ? (
              <p className="text-destructive text-sm" role="alert">
                {error}
              </p>
            ) : null}

            <Button type="submit" className="w-full" disabled={busy}>
              {mode === "login"
                ? method === "magic_link"
                  ? "メールにリンクを送る"
                  : "ログイン"
                : "登録して続ける"}
            </Button>
          </form>

          <p className="text-muted-foreground text-xs leading-relaxed">
            まだ Supabase Auth のメール確認を有効にしている場合は、登録後に確認メールの
            リンクを開いてからログインしてください。
          </p>

          <Button variant="link" className="px-0" asChild>
            <Link href="/">トップへ戻る</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

