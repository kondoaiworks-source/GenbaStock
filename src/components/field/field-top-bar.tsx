"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

type FieldTopBarProps = {
  title: string;
  subtitle?: string;
  backHref: string;
  backLabel?: string;
  rightSlot?: ReactNode;
};

export function FieldTopBar({
  title,
  subtitle,
  backHref,
  backLabel = "戻る",
  rightSlot,
}: FieldTopBarProps) {
  return (
    <header className="bg-background/95 supports-backdrop-filter:bg-background/80 sticky top-0 z-10 border-b backdrop-blur">
      <div className="flex items-center gap-2 px-3 py-3">
        <Button variant="ghost" size="icon" className="shrink-0" asChild>
          <Link href={backHref} aria-label={backLabel}>
            <ChevronLeft className="size-5" />
          </Link>
        </Button>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{title}</p>
          {subtitle != null && subtitle !== "" && (
            <p className="text-muted-foreground truncate text-xs">{subtitle}</p>
          )}
        </div>
        {rightSlot ? <div className="shrink-0">{rightSlot}</div> : null}
      </div>
    </header>
  );
}
