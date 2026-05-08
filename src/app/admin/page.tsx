"use client";

import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

type Role = "field_supervisor" | "office" | "admin";

type OrgUser = {
  userId: string;
  fullName: string | null;
  email: string | null;
  role: Role | null;
};

export default function AdminPage() {
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);
  const [users, setUsers] = useState<OrgUser[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  useEffect(() => {
    if (!supabase) return;
    let alive = true;
    (async () => {
      setError(null);
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) return;

      // memberships から自組織の user_id 一覧を取得（RLSで admin/office だけ可能）
      const { data: ms, error: mErr } = await supabase
        .from("memberships")
        .select("user_id")
        .eq("is_primary", true);
      if (!alive) return;
      if (mErr) {
        setError(mErr.message);
        return;
      }
      const ids = (ms ?? []).map((m) => m.user_id as string);
      if (ids.length === 0) {
        setUsers([]);
        return;
      }

      const { data: ps, error: pErr } = await supabase
        .from("profiles")
        .select("id,full_name,role")
        .in("id", ids);
      if (!alive) return;
      if (pErr) {
        setError(pErr.message);
        return;
      }

      setUsers(
        (ps ?? [])
          .map((p) => ({
            userId: p.id as string,
            fullName: (p.full_name as string) ?? null,
            email: null,
            role: (p.role as Role) ?? null,
          }))
          .sort((a, b) => (a.fullName ?? a.userId).localeCompare(b.fullName ?? b.userId)),
      );
    })();
    return () => {
      alive = false;
    };
  }, [supabase]);

  async function setRole(userId: string, role: Role) {
    setBusyId(userId);
    setError(null);
    setInfo(null);
    try {
      const res = await fetch("/api/admin/set-role", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, role }),
      });
      const json = (await res.json().catch(() => null)) as
        | { ok: true }
        | { ok: false; error: string }
        | null;
      if (!res.ok || !json || json.ok !== true) {
        throw new Error((json as any)?.error ?? `更新に失敗しました (${res.status})`);
      }
      setUsers((prev) => prev.map((u) => (u.userId === userId ? { ...u, role } : u)));
      setInfo("更新しました。");
      window.setTimeout(() => setInfo(null), 2500);
    } catch (e) {
      setError(e instanceof Error ? e.message : "更新に失敗しました");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-4 px-6 py-8">
      <h1 className="text-xl font-semibold tracking-tight">管理者</h1>
      <p className="text-muted-foreground text-sm">
        ユーザーのロールを変更できます（現場監督 / 事務 / 管理者）。
      </p>

      {error ? (
        <div className="text-destructive rounded-lg border p-3 text-sm" role="alert">
          {error}
        </div>
      ) : null}
      {info ? (
        <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-3 text-sm" role="status">
          {info}
        </div>
      ) : null}

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">ユーザー一覧</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {users.length === 0 ? (
            <p className="text-muted-foreground py-6 text-center text-sm">
              ユーザーが見つかりません。
            </p>
          ) : (
            users.map((u) => (
              <div
                key={u.userId}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-card px-3 py-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">
                    {u.fullName ?? "（名前未設定）"}
                  </p>
                  <p className="text-muted-foreground truncate text-xs">{u.userId}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="outline">{u.role ?? "未設定"}</Badge>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant={u.role === "field_supervisor" ? "default" : "outline"}
                      disabled={busyId === u.userId}
                      onClick={() => void setRole(u.userId, "field_supervisor")}
                    >
                      現場
                    </Button>
                    <Button
                      size="sm"
                      variant={u.role === "office" ? "default" : "outline"}
                      disabled={busyId === u.userId}
                      onClick={() => void setRole(u.userId, "office")}
                    >
                      事務
                    </Button>
                    <Button
                      size="sm"
                      variant={u.role === "admin" ? "default" : "outline"}
                      disabled={busyId === u.userId}
                      onClick={() => void setRole(u.userId, "admin")}
                    >
                      管理
                    </Button>
                  </div>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}

