import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function SetupPage() {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-gradient-to-b from-background to-muted/30 px-4 py-10">
      <Card className="w-full max-w-xl">
        <CardHeader>
          <CardTitle className="text-lg">初期設定が必要です</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          <p className="text-muted-foreground leading-relaxed">
            Supabase の接続情報が未設定のため、ログインや画像保存ができません。
            `.env.local`（ローカル）または Vercel の Environment Variables に以下を設定してください。
          </p>
          <pre className="bg-muted overflow-auto rounded-lg p-3 text-xs">
{`NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...`}
          </pre>
          <div className="flex flex-wrap gap-2">
            <Button asChild>
              <Link href="/login">ログインへ</Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href="/">トップへ</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

