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
    paddingBottom: 40,
    paddingHorizontal: 36,
    fontSize: 9,
    fontFamily: PDF_FONT_FAMILY,
    lineHeight: 1.35,
  },
  title: {
    fontSize: 15,
    marginBottom: 6,
    fontFamily: PDF_FONT_FAMILY,
  },
  subtitle: { fontSize: 10, marginBottom: 16, color: "#333" },
  section: { marginTop: 12, marginBottom: 6, fontSize: 11, fontWeight: 600 },
  row: {
    flexDirection: "row",
    borderBottomWidth: 0.5,
    borderBottomColor: "#ccc",
    paddingVertical: 4,
  },
  cellNo: { width: "8%" },
  cellCat: { width: "14%" },
  cellTime: { width: "18%" },
  cellOcr: { width: "60%" },
  header: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#000",
    paddingBottom: 4,
    marginBottom: 2,
    fontWeight: 600,
  },
  footer: {
    position: "absolute",
    bottom: 24,
    right: 36,
    left: 36,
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

type PhotoLedgerDocumentProps = {
  project: MockProject;
  generatedAtIso: string;
};

export function PhotoLedgerDocument({
  project,
  generatedAtIso,
}: PhotoLedgerDocumentProps) {
  const { ok, alerts } = validateProjectPhotos(project);
  const records = [...project.photoRecords].sort(
    (a, b) => +new Date(a.capturedAt) - +new Date(b.capturedAt),
  );

  return (
    <Document
      title={`写真台帳_${project.name}`}
      author="fence-photo-ledger"
      language="ja"
    >
      <Page size="A4" style={styles.page}>
        <Text style={styles.title}>工事写真台帳（フェンス施工）</Text>
        <Text style={styles.subtitle}>
          案件名: {project.name}
          {"\n"}
          現場住所: {project.siteAddress || "—"}
          {"\n"}
          図面: {project.drawingFileName || "未登録"}
          {"\n"}
          写真枚数（合計）: {totalPhotoCount(project)} 枚 — 必須充足:{" "}
          {ok ? "OK" : `NG（${alerts.length} 件不足）`}
          {"\n"}
          出力日時: {formatWhen(generatedAtIso)}
        </Text>

        <Text style={styles.section}>区分別 枚数サマリー</Text>
        <View style={styles.header}>
          <Text style={{ width: "40%" }}>区分</Text>
          <Text style={{ width: "20%" }}>現枚数</Text>
          <Text style={{ width: "20%" }}>必須</Text>
          <Text style={{ width: "20%" }}>判定</Text>
        </View>
        {PHOTO_CATEGORY_SLUGS.map((slug) => {
          const req = project.requirements.find((r) => r.category === slug);
          const min = req?.minCount ?? 0;
          const have = project.photoCounts[slug] ?? 0;
          const pass = have >= min;
          return (
            <View key={slug} style={styles.row}>
              <Text style={{ width: "40%" }}>
                {PHOTO_CATEGORY_LABELS[slug]}
              </Text>
              <Text style={{ width: "20%" }}>{have}</Text>
              <Text style={{ width: "20%" }}>{min}</Text>
              <Text style={{ width: "20%" }}>{pass ? "OK" : "不足"}</Text>
            </View>
          );
        })}

        <Text style={styles.section}>写真一覧（解析ログ）</Text>
        <Text style={{ fontSize: 8, color: "#444", marginBottom: 4 }}>
          ※ 実装完了後はサムネイル画像をここに配置します。現状はメタデータのみです。
        </Text>
        <View style={styles.header}>
          <Text style={styles.cellNo}>No</Text>
          <Text style={styles.cellCat}>区分</Text>
          <Text style={styles.cellTime}>記録時刻</Text>
          <Text style={styles.cellOcr}>黒板OCR / 備考</Text>
        </View>
        {records.length === 0 ? (
          <Text style={{ marginTop: 8 }}>写真記録はまだありません。</Text>
        ) : (
          records.map((r, idx) => (
            <View key={r.id} style={styles.row}>
              <Text style={styles.cellNo}>{idx + 1}</Text>
              <Text style={styles.cellCat}>
                {PHOTO_CATEGORY_LABELS[r.category]}
              </Text>
              <Text style={styles.cellTime}>{formatWhen(r.capturedAt)}</Text>
              <Text style={styles.cellOcr}>
                {r.source === "vision" ? "[Vision] " : "[模擬] "}
                {r.ocr
                  ? [
                      r.ocr.date ? `日:${r.ocr.date}` : null,
                      r.ocr.projectName ? `事:${r.ocr.projectName}` : null,
                      r.ocr.workType ? `工:${r.ocr.workType}` : null,
                    ]
                      .filter(Boolean)
                      .join(" / ") || "—"
                  : "黒板OCR なし"}
              </Text>
            </View>
          ))
        )}

        {alerts.length > 0 ? (
          <>
            <Text style={styles.section}>不足アラート</Text>
            {alerts.map((a) => (
              <Text key={`${a.category}-${a.missing}`} style={{ marginBottom: 2 }}>
                ・{a.message}
              </Text>
            ))}
          </>
        ) : null}

        <Text
          style={styles.footer}
          fixed
          render={({ pageNumber, totalPages }) =>
            `写真台帳 — ${project.name} — ${pageNumber} / ${totalPages}`
          }
        />
      </Page>
    </Document>
  );
}
