import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export default async function FieldLayout({ children }: { children: ReactNode }) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    redirect("/setup");
  }
  const { data } = await supabase.auth.getUser();
  if (!data.user) {
    redirect("/login?next=/field");
  }
  return <div className="bg-background min-h-dvh">{children}</div>;
}
