import { Document, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import {
  PHOTO_CATEGORY_LABELS,
  PHOTO_CATEGORY_SLUGS,
} from "@/lib/constants/photo-categories";
import type { MockProject } from "@/lib/mock/field-types";
import {
  totalPhotoCount,
  validateProjectPhotos,
} from "@/lib/validation/photo-requirements";
import { PDF_FONT_FAMILY } from "@/pdf/register-fonts";

const styles = StyleSheet.create({
  page: {
    paddingTop: 40,
    paddingBottom: 44,
    paddingHorizontal: 40,
    fontSize: 10,
    fontFamily: PDF_FONT_FAMILY,
    lineHeight: 1.45,
  },
  h1: { fontSize: 16, marginBottom: 14 },
  h2: {
    fontSize: 12,
    marginTop: 14,
    marginBottom: 6,
    borderBottomWidth: 0.5,
    borderBottomColor: "#000",
    paddingBottom: 2,
  },
  p: { marginBottom: 6, textAlign: "justify" },
  listRow: { flexDirection: "row", marginBottom: 3 },
  listLabel: { width: "32%", fontWeight: 600 },
  listValue: { width: "68%" },
  footer: {
    position: "absolute",
    bottom: 24,
    left: 40,
    right: 40,
    fontSize: 8,
    color: "#666",
    textAlign: "center",
  },
});

function formatWhen(iso: string): string {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleString("ja-JP", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

type CompletionReportDocumentProps = {
  project: MockProject;
  generatedAtIso: string;
};

export function CompletionReportDocument({
  project,
  generatedAtIso,
}: CompletionReportDocumentProps) {
  const { ok, alerts } = validateProjectPhotos(project);

  return (
    <Document
      title={`完成報告_${project.name}`}
      author="fence-photo-ledger"
      language="ja"
    >
      <Page size="A4" style={styles.page}>
        <Text style={styles.h1}>フェンス工事 完成報告（案）</Text>

        <Text style={styles.h2}>1. 工事概要</Text>
        <View style={styles.listRow}>
          <Text style={styles.listLabel}>工事件名</Text>
          <Text style={styles.listValue}>{project.name}</Text>
        </View>
        <View style={styles.listRow}>
          <Text style={styles.listLabel}>工事場所</Text>
          <Text style={styles.listValue}>
            {project.siteAddress || "（記載なし）"}
          </Text>
        </View>
        <View style={styles.listRow}>
          <Text style={styles.listLabel}>参照図面</Text>
          <Text style={styles.listValue}>
            {project.drawingFileName || "（未登録）"}
          </Text>
        </View>
        <View style={styles.listRow}>
          <Text style={styles.listLabel}>写真枚数（合計）</Text>
          <Text style={styles.listValue}>
            {totalPhotoCount(project)} 枚（台帳システム集計）
          </Text>
        </View>
        <View style={styles.listRow}>
          <Text style={styles.listLabel}>必須写真の状態</Text>
          <Text style={styles.listValue}>
            {ok
              ? "全ての必須区分を満たしています。"
              : `不足あり（${alerts.length} 件）。提出前に現場で追加撮影が必要です。`}
          </Text>
        </View>

        <Text style={styles.h2}>2. 施工内容</Text>
        <Text style={styles.p}>
          本工事は、物件周囲に定めるフェンスの新設（または更新）工事であり、地先入りから完成までの主要工程を写真により記録するものです。掘削・基礎・柱建込・完成の各段階において、届出様式が求める区分に沿って撮影・整理しています。
        </Text>

        <Text style={styles.h2}>3. 写真記録（区分別）</Text>
        {PHOTO_CATEGORY_SLUGS.map((slug) => (
          <View key={slug} style={styles.listRow}>
            <Text style={styles.listLabel}>{PHOTO_CATEGORY_LABELS[slug]}</Text>
            <Text style={styles.listValue}>
              {project.photoCounts[slug] ?? 0} 枚（解析・手入力集計）
            </Text>
          </View>
        ))}

        <Text style={styles.h2}>4. 提出・留意事項</Text>
        <Text style={styles.p}>
          本書はアプリから自動生成したドラフトです。管轄窓口の指定様式・添付枚数・黒板記載要件に合わせて、事務担当により最終修正のうえ提出してください。写真台帳PDFとあわせてセット提出することを推奨します。
        </Text>
        {!ok ? (
          <Text style={[styles.p, { color: "#a60" }]}>
            現在、必須写真の不足が検知されています。アラート内容を確認し、現場監督アプリから不足区分の写真を追加登録した後に再出力してください。
          </Text>
        ) : null}

        <Text style={[styles.p, { marginTop: 10, fontSize: 9 }]}>
          出力日時: {formatWhen(generatedAtIso)}
        </Text>

        <Text
          style={styles.footer}
          fixed
          render={({ pageNumber, totalPages }) =>
            `完成報告（案） — ${project.name} — ${pageNumber} / ${totalPages}`
          }
        />
      </Page>
    </Document>
  );
}
