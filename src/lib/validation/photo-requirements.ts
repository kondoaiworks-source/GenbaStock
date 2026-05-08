import {
  computeAlerts,
  type MockProject,
  type PhotoAlert,
} from "@/lib/mock/field-types";

/** 案件単位の必須写真チェック（DB 実装時も同じ集計式に寄せる） */
export function validateProjectPhotos(project: MockProject): {
  ok: boolean;
  alerts: PhotoAlert[];
} {
  const alerts = computeAlerts([project]);
  return { ok: alerts.length === 0, alerts };
}

export function totalPhotoCount(project: MockProject): number {
  return Object.values(project.photoCounts).reduce((a, b) => a + b, 0);
}
