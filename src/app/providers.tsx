"use client";

import type { ReactNode } from "react";
import { FieldMockProvider } from "@/components/field/field-mock-provider";

export function AppProviders({ children }: { children: ReactNode }) {
  return <FieldMockProvider>{children}</FieldMockProvider>;
}
