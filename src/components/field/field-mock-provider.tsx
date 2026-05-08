"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { PhotoCategorySlug } from "@/lib/constants/photo-categories";
import {
  computeAlerts,
  createDefaultRequirements,
  createEmptyPhotoCounts,
  loadMockProjects,
  MOCK_PROJECTS_SEED,
  persistMockProjects,
  type MockProject,
  type PhotoAlert,
  type PhotoRecordOcr,
  type PhotoRecord,
} from "@/lib/mock/field-types";

type FieldMockContextValue = {
  projects: MockProject[];
  alerts: PhotoAlert[];
  addProject: (input: {
    name: string;
    siteAddress: string;
    drawingFileName: string | null;
  }) => string;
  setProjectDrawing: (
    projectId: string,
    drawingFileName: string | null,
  ) => void;
  /** 1枚分の解析結果を追記（枚数・台帳ログを同時更新） */
  addPhotoWithAnalysis: (
    projectId: string,
    payload: {
      category: PhotoCategorySlug;
      ocr: PhotoRecordOcr | null;
      source: PhotoRecord["source"];
    },
  ) => void;
  resetToSeed: () => void;
  getProject: (id: string) => MockProject | undefined;
};

const FieldMockContext = createContext<FieldMockContextValue | null>(null);

function newId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `p_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

export function FieldMockProvider({ children }: { children: ReactNode }) {
  const [projects, setProjects] = useState<MockProject[]>(MOCK_PROJECTS_SEED);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setProjects(loadMockProjects());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    persistMockProjects(projects);
  }, [projects, hydrated]);

  const alerts = useMemo(() => computeAlerts(projects), [projects]);

  const addProject = useCallback(
    (input: {
      name: string;
      siteAddress: string;
      drawingFileName: string | null;
    }) => {
      const id = newId();
      const next: MockProject = {
        id,
        name: input.name.trim(),
        siteAddress: input.siteAddress.trim(),
        drawingFileName: input.drawingFileName,
        photoCounts: createEmptyPhotoCounts(),
        requirements: createDefaultRequirements(),
        createdAt: new Date().toISOString(),
        photoRecords: [],
      };
      setProjects((prev) => [...prev, next]);
      return id;
    },
    [],
  );

  const setProjectDrawing = useCallback(
    (projectId: string, drawingFileName: string | null) => {
      setProjects((prev) =>
        prev.map((p) =>
          p.id === projectId ? { ...p, drawingFileName } : p,
        ),
      );
    },
    [],
  );

  const addPhotoWithAnalysis = useCallback(
    (
      projectId: string,
      payload: {
        category: PhotoCategorySlug;
        ocr: PhotoRecordOcr | null;
        source: PhotoRecord["source"];
      },
    ) => {
      const recordId = newId();
      const record: PhotoRecord = {
        id: recordId,
        category: payload.category,
        capturedAt: new Date().toISOString(),
        ocr: payload.ocr,
        source: payload.source,
      };
      setProjects((prev) =>
        prev.map((p) => {
          if (p.id !== projectId) return p;
          const nextRecords = [...p.photoRecords, record].slice(-300);
          return {
            ...p,
            photoCounts: {
              ...p.photoCounts,
              [payload.category]:
                (p.photoCounts[payload.category] ?? 0) + 1,
            },
            photoRecords: nextRecords,
          };
        }),
      );
    },
    [],
  );

  const resetToSeed = useCallback(() => {
    localStorage.removeItem("fence-field-mock-v1");
    setProjects(loadMockProjects());
  }, []);

  const getProject = useCallback(
    (id: string) => projects.find((p) => p.id === id),
    [projects],
  );

  const value = useMemo(
    () => ({
      projects,
      alerts,
      addProject,
      setProjectDrawing,
      addPhotoWithAnalysis,
      resetToSeed,
      getProject,
    }),
    [
      projects,
      alerts,
      addProject,
      setProjectDrawing,
      addPhotoWithAnalysis,
      resetToSeed,
      getProject,
    ],
  );

  return (
    <FieldMockContext.Provider value={value}>{children}</FieldMockContext.Provider>
  );
}

export function useFieldMock() {
  const ctx = useContext(FieldMockContext);
  if (!ctx) {
    throw new Error("useFieldMock must be used within FieldMockProvider");
  }
  return ctx;
}
