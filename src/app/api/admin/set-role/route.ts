import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const bodySchema = z.object({
  userId: z.string().min(1),
  role: z.enum(["field_supervisor", "office", "admin"]),
});

export async function POST(req: Request) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      { ok: false, error: "Supabase 未設定です" },
      { status: 503 },
    );
  }

  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) {
    return NextResponse.json(
      { ok: false, error: "ログインしてください" },
      { status: 401 },
    );
  }

  const payload = bodySchema.safeParse(await req.json().catch(() => null));
  if (!payload.success) {
    return NextResponse.json(
      { ok: false, error: "リクエスト形式が不正です" },
      { status: 400 },
    );
  }

  // 管理者チェック
  const { data: me } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", auth.user.id)
    .maybeSingle();

  if (me?.role !== "admin") {
    return NextResponse.json(
      { ok: false, error: "権限がありません" },
      { status: 403 },
    );
  }

  const { error } = await supabase
    .from("profiles")
    .update({ role: payload.data.role })
    .eq("id", payload.data.userId);

  if (error) {
    return NextResponse.json(
      { ok: false, error: error.message },
      { status: 400 },
    );
  }

  return NextResponse.json({ ok: true });
}

