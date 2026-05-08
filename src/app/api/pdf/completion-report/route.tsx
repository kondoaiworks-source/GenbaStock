import { NextResponse } from "next/server";
import { Document, renderToBuffer } from "@react-pdf/renderer";
import React, { type ComponentProps, type ReactElement } from "react";
import { mockProjectSchema } from "@/lib/mock/mock-project-schema";
import type { MockProject } from "@/lib/mock/field-types";
import { CompletionReportDocument } from "@/pdf/completion-report-document";
import { registerJapaneseFonts } from "@/pdf/register-fonts";

type DocRoot = ReactElement<ComponentProps<typeof Document>>;

export const maxDuration = 120;

export async function POST(req: Request) {
  try {
    const body: unknown = await req.json();
    if (!body || typeof body !== "object" || !("project" in body)) {
      return NextResponse.json(
        { error: "project が必要です" },
        { status: 400 },
      );
    }
    const parsed = mockProjectSchema.safeParse(
      (body as { project: unknown }).project,
    );
    if (!parsed.success) {
      return NextResponse.json(
        { error: "project の形式が不正です", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const project = parsed.data as MockProject;

    registerJapaneseFonts();
    const generatedAtIso = new Date().toISOString();
    const buf = await renderToBuffer(
      React.createElement(CompletionReportDocument, {
        project,
        generatedAtIso,
      }) as DocRoot,
    );

    const filenameAscii = `completion-report_${project.id}.pdf`;
    return new NextResponse(new Uint8Array(buf), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filenameAscii}"`,
      },
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : "PDF 生成に失敗しました";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
