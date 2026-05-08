import {
  PHOTO_CATEGORY_LABELS,
  PHOTO_CATEGORY_SLUGS,
  type PhotoCategorySlug,
} from "@/lib/constants/photo-categories";

export type FieldProjectId = string;

export type PhotoCounts = Record<PhotoCategorySlug, number>;

export type CategoryRequirement = {
  category: PhotoCategorySlug;
  minCount: number;
};

export type PhotoRecordOcr = {
  date: string | null;
  projectName: string | null;
  workType: string | null;
};

/** 1枚分の解析結果（台帳 PDF 用）。実装後は DB の photos に相当 */
export type PhotoRecord = {
  id: string;
  category: PhotoCategorySlug;
  capturedAt: string;
  ocr: PhotoRecordOcr | null;
  source: "vision" | "mock";
};

export type MockProject = {
  id: FieldProjectId;
  name: string;
  siteAddress: string;
  drawingFileName: string | null;
  photoCounts: PhotoCounts;
  requirements: CategoryRequirement[];
  createdAt: string;
  photoRecords: PhotoRecord[];
};

const DEFAULT_REQUIREMENTS: CategoryRequirement[] = PHOTO_CATEGORY_SLUGS.map(
  (category) => ({ category, minCount: 1 }),
);

function emptyCounts(): PhotoCounts {
  return PHOTO_CATEGORY_SLUGS.reduce(
    (acc, slug) => {
      acc[slug] = 0;
      return acc;
    },
    {} as PhotoCounts,
  );
}

export function createEmptyPhotoCounts(): PhotoCounts {
  return emptyCounts();
}

export function createDefaultRequirements(): CategoryRequirement[] {
  return DEFAULT_REQUIREMENTS.map((r) => ({ ...r }));
}

export const MOCK_PROJECTS_SEED: MockProject[] = [
  {
    id: "p_demo_001",
    name: "〇〇町第3区画 フェンス新設",
    siteAddress: "〇〇市△△町3-15-2",
    drawingFileName: "平面図_区画3.pdf",
    photoCounts: {
      ...emptyCounts(),
      pre_construction: 1,
      excavation: 1,
      column_install: 2,
      completion: 0,
    },
    requirements: createDefaultRequirements(),
    createdAt: new Date().toISOString(),
    photoRecords: [
      {
        id: "demo-rec-1",
        category: "pre_construction",
        capturedAt: new Date().toISOString(),
        ocr: {
          date: "2026-05-01",
          projectName: "〇〇町第3区画 フェンス新設",
          workType: "フェンス新設",
        },
        source: "vision",
      },
      {
        id: "demo-rec-2",
        category: "excavation",
        capturedAt: new Date().toISOString(),
        ocr: null,
        source: "mock",
      },
      {
        id: "demo-rec-3",
        category: "column_install",
        capturedAt: new Date().toISOString(),
        ocr: {
          date: "2026-05-03",
          projectName: null,
          workType: "立込",
        },
        source: "vision",
      },
      {
        id: "demo-rec-4",
        category: "column_install",
        capturedAt: new Date().toISOString(),
        ocr: null,
        source: "mock",
      },
    ],
  },
];

const STORAGE_KEY = "fence-field-mock-v1";

function migrateProject(raw: unknown): MockProject {
  const p = raw as MockProject;
  return {
    ...p,
    photoRecords: Array.isArray(p.photoRecords) ? p.photoRecords : [],
  };
}

export function loadMockProjects(): MockProject[] {
  if (typeof window === "undefined") return MOCK_PROJECTS_SEED;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return MOCK_PROJECTS_SEED;
    const parsed = JSON.parse(raw) as unknown[];
    if (!Array.isArray(parsed) || parsed.length === 0) return MOCK_PROJECTS_SEED;
    return parsed.map(migrateProject);
  } catch {
    return MOCK_PROJECTS_SEED;
  }
}

export function persistMockProjects(projects: MockProject[]) {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
}

export type PhotoAlert = {
  projectId: FieldProjectId;
  projectName: string;
  category: PhotoCategorySlug;
  message: string;
  missing: number;
};

export function computeAlerts(projects: MockProject[]): PhotoAlert[] {
  const out: PhotoAlert[] = [];
  for (const p of projects) {
    for (const req of p.requirements) {
      const have = p.photoCounts[req.category] ?? 0;
      const missing = req.minCount - have;
      if (missing > 0) {
        out.push({
          projectId: p.id,
          projectName: p.name,
          category: req.category,
          message: `${PHOTO_CATEGORY_LABELS[req.category]}の写真が${missing}枚不足しています`,
          missing,
        });
      }
    }
  }
  return out;
}
