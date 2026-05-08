import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export default async function OfficeLayout({
  children,
}: {
  children: ReactNode;
}) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    redirect("/setup");
  }
  const { data } = await supabase.auth.getUser();
  if (!data.user) {
    redirect("/login?next=/office");
  }
  return <>{children}</>;
}

