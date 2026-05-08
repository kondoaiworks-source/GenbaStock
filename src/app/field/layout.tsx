import type { ReactNode } from "react";

export default function FieldLayout({ children }: { children: ReactNode }) {
  return <div className="bg-background min-h-dvh">{children}</div>;
}
