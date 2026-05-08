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
  type MockProject,
  type PhotoAlert,
  type PhotoRecordOcr,
  type PhotoRecord,
} from "@/lib/mock/field-types";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

export type AddProjectResult =
  | { ok: true; id: string }
  | { ok: false; message: string };

type FieldMockContextValue = {
  projects: MockProject[];
  alerts: PhotoAlert[];
  addProject: (input: {
    name: string;
    siteAddress: string;
    drawingFileName: string | null;
  }) => Promise<AddProjectResult>;
  setProjectDrawing: (
    projectId: string,
    drawingFileName: string | null,
  ) => void;
  uploadPhotoAndAnalyze: (
    projectId: string,
    file: File,
  ) => Promise<{ ok: true } | { ok: false; error: string }>;
  /** 1枚分の解析結果を追記（枚数・台帳ログを同時更新） */
  addPhotoWithAnalysis: (
    projectId: string,
    payload: {
      category: PhotoCategorySlug;
      ocr: PhotoRecordOcr | null;
      source: PhotoRecord["source"];
    },
  ) => void;
  refresh: () => Promise<void>;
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
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);
  const [projects, setProjects] = useState<MockProject[]>([]);
  const [hydrated, setHydrated] = useState(false);

  const loadAll = useCallback(async () => {
    if (!supabase) {
      setProjects([]);
      return;
    }
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) {
      setProjects([]);
      return;
    }

    const { data: rows, error } = await supabase
      .from("projects")
      .select("id,name,site_address,created_at")
      .order("created_at", { ascending: false });
    if (error) throw error;

    const projectIds = (rows ?? []).map((r) => r.id as string);
    if (projectIds.length === 0) {
      setProjects([]);
      return;
    }

    const { data: reqRows } = await supabase
      .from("project_requirements")
      .select("project_id,category,min_count")
      .in("project_id", projectIds);

    const { data: photoRows } = await supabase
      .from("photos")
      .select(
        "id,project_id,category,ocr_date,ocr_project_name,ocr_work_type,created_at",
      )
      .in("project_id", projectIds)
      .order("created_at", { ascending: true })
      .limit(3000);

    const next: MockProject[] = (rows ?? []).map((r) => {
      const id = r.id as string;
      const requirements = (reqRows ?? [])
        .filter((x) => (x.project_id as string) === id)
        .map((x) => ({
          category: x.category as PhotoCategorySlug,
          minCount: x.min_count as number,
        }));

      const photoRecords: PhotoRecord[] = (photoRows ?? [])
        .filter((p) => (p.project_id as string) === id)
        .filter((p) => typeof p.category === "string")
        .map((p) => ({
          id: p.id as string,
          category: p.category as PhotoCategorySlug,
          capturedAt: (p.created_at as string) ?? new Date().toISOString(),
          ocr: {
            date: (p.ocr_date as string) ?? null,
            projectName: (p.ocr_project_name as string) ?? null,
            workType: (p.ocr_work_type as string) ?? null,
          },
          source: "vision",
        }));

      const counts = createEmptyPhotoCounts();
      for (const rec of photoRecords) {
        counts[rec.category] = (counts[rec.category] ?? 0) + 1;
      }

      return {
        id,
        name: (r.name as string) ?? "",
        siteAddress: (r.site_address as string) ?? "",
        drawingFileName: null,
        photoCounts: counts,
        requirements:
          requirements.length > 0 ? requirements : createDefaultRequirements(),
        createdAt: (r.created_at as string) ?? new Date().toISOString(),
        photoRecords,
      };
    });

    setProjects(next);
  }, [supabase]);

  useEffect(() => {
    let alive = true;
    (async () => {
      if (!supabase) {
        if (alive) setHydrated(true);
        return;
      }
      try {
        await loadAll();
      } catch (e) {
        if (alive) console.error(e);
      } finally {
        if (alive) setHydrated(true);
      }
    })();
    return () => {
      alive = false;
    };
  }, [loadAll]);

  const alerts = useMemo(() => computeAlerts(projects), [projects]);

  const addProject = useCallback(
    async (input: {
      name: string;
      siteAddress: string;
      drawingFileName: string | null;
    }): Promise<AddProjectResult> => {
      if (!supabase) {
        return { ok: false, message: "Supabase が未設定です（環境変数を確認）" };
      }
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) {
        return { ok: false, message: "ログインしてください" };
      }

      // 直接 INSERT は projects の RLS で弾かれる環境があるため、
      // SECURITY DEFINER の create_field_project で org / memberships を確保してから作成する。
      const { data: createdId, error } = await supabase.rpc("create_field_project", {
        p_name: input.name.trim(),
        p_site_address: input.siteAddress.trim(),
      });
      if (error || createdId == null) {
        console.error(error);
        return {
          ok: false,
          message: error?.message ?? "案件の作成に失敗しました（create_field_project）",
        };
      }
      const projectId = String(createdId);

      const { error: pmErr } = await supabase.from("project_members").insert({
        project_id: projectId,
        user_id: auth.user.id,
      });
      if (pmErr) {
        console.error(pmErr);
        return {
          ok: false,
          message: pmErr.message ?? "メンバー登録に失敗しました（project_members）",
        };
      }

      const { data, error: fetchErr } = await supabase
        .from("projects")
        .select("id,name,site_address,created_at")
        .eq("id", projectId)
        .maybeSingle();
      if (fetchErr || !data) {
        console.error(fetchErr);
        return {
          ok: false,
          message: fetchErr?.message ?? "作成した案件の取得に失敗しました（projects）",
        };
      }

      const reqs = createDefaultRequirements().map((r) => ({
        project_id: projectId,
        category: r.category,
        min_count: r.minCount,
      }));
      const { error: reqErr } = await supabase
        .from("project_requirements")
        .insert(reqs);
      if (reqErr) {
        console.error(reqErr);
        return {
          ok: false,
          message: reqErr.message ?? "必須区分の登録に失敗しました（project_requirements）",
        };
      }

      const next: MockProject = {
        id: projectId,
        name: (data.name as string) ?? input.name.trim(),
        siteAddress: (data.site_address as string) ?? input.siteAddress.trim(),
        drawingFileName: input.drawingFileName,
        photoCounts: createEmptyPhotoCounts(),
        requirements: createDefaultRequirements(),
        createdAt: (data.created_at as string) ?? new Date().toISOString(),
        photoRecords: [],
      };
      setProjects((prev) => [next, ...prev]);
      return { ok: true, id: projectId };
    },
    [supabase],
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

  const uploadPhotoAndAnalyze = useCallback(
    async (projectId: string, file: File) => {
      try {
        if (!supabase) {
          return { ok: false, error: "Supabase 未設定です（/setup を確認）" } as const;
        }
        const { data: auth } = await supabase.auth.getUser();
        if (!auth.user) {
          return { ok: false, error: "ログインしてください" } as const;
        }

        const ext = (file.name.split(".").pop() || "jpg")
          .toLowerCase()
          .replace(/[^a-z0-9]/g, "");
        const objectPath = `${projectId}/${newId()}.${ext}`;

        const up = await supabase.storage
          .from("photos")
          .upload(objectPath, file, {
            upsert: false,
            contentType: file.type || "image/jpeg",
          });
        if (up.error) {
          return { ok: false, error: up.error.message } as const;
        }

        const fd = new FormData();
        fd.append("file", file);
        const res = await fetch("/api/analyze-photo", { method: "POST", body: fd });
        const json = (await res.json().catch(() => null)) as any;
        if (!res.ok || !json?.ok) {
          return {
            ok: false,
            error: json?.error ?? "解析に失敗しました",
          } as const;
        }

        const ins = await supabase
          .from("photos")
          .insert({
            project_id: projectId,
            storage_bucket: "photos",
            storage_path: objectPath,
            category: json.category,
            category_confidence: json.categoryConfidence ?? null,
            ocr_date: json.ocr?.date ?? null,
            ocr_project_name: json.ocr?.projectName ?? null,
            ocr_work_type: json.ocr?.workType ?? null,
            raw_vision_response: json,
            uploaded_by: auth.user.id,
            taken_at: new Date().toISOString(),
          })
          .select("id,created_at")
          .single();
        if (ins.error || !ins.data) {
          return {
            ok: false,
            error: ins.error?.message ?? "DB保存に失敗しました",
          } as const;
        }

        addPhotoWithAnalysis(projectId, {
          category: json.category,
          ocr: json.ocr ?? null,
          source: "vision",
        });

        return { ok: true } as const;
      } catch (e) {
        return {
          ok: false,
          error: e instanceof Error ? e.message : "失敗しました",
        } as const;
      }
    },
    [supabase, addPhotoWithAnalysis],
  );

  const refresh = useCallback(async () => {
    await loadAll();
  }, [loadAll]);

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
      uploadPhotoAndAnalyze,
      addPhotoWithAnalysis,
      refresh,
      getProject,
    }),
    [
      projects,
      alerts,
      addProject,
      setProjectDrawing,
      uploadPhotoAndAnalyze,
      addPhotoWithAnalysis,
      refresh,
      getProject,
    ],
  );

  if (!hydrated) {
    return (
      <div className="text-muted-foreground flex min-h-dvh items-center justify-center text-sm">
        読み込み中…
      </div>
    );
  }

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
