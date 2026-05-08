import { createBrowserClient } from "@supabase/ssr";

export function getSupabasePublicEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
  return { url, anonKey, ok: url.length > 0 && anonKey.length > 0 };
}

export function createSupabaseBrowserClient() {
  const env = getSupabasePublicEnv();
  if (!env.ok) return null;
  return createBrowserClient(env.url, env.anonKey);
}

