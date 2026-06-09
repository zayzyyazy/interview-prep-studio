import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { buildSeedData } from "../data/seed";
import { createPersistence } from "../services/persistence";
import {
  runAiTask,
  isOpenAiConfigured,
  type AiTask,
  type AiResult,
  type AiRunContext,
  generateCompanyInsights,
  generateRoleInsights,
  generateProjectRecommendations,
  generateInterviewQuestions,
  generateDraftAnswers,
  polishInterviewAnswerFromRough,
} from "../services/aiService";
import { applyGeneratedAnswerRow, mergeSpeakingTipsIntoNotes } from "../utils/applyGeneratedAnswerRow";
import { selectRelevantSnapshotsForPrompt } from "../services/promptTemplates";
import {
  buildRecommendationsForCompany,
  buildRecommendationsWithOpenAi,
} from "../services/projectRelevanceService";
import type {
  AppData,
  AppSettings,
  CompanyPrep,
  CompanyStatus,
  PersistedRoot,
  ProjectRecommendation,
  ProjectSnapshot,
  Question,
  QuestionCategory,
  QuestionImportance,
  QuestionStatus,
  ResumeProfile,
} from "../types";
import { applyProgressToApp } from "../utils/progress";
import { newId } from "../utils/id";
import {
  defaultPersistedRoot,
  normalizeAppData,
  parsePersistedRootJson,
  serializePersistedRoot,
} from "../services/persistedStore";

export type AppRoute =
  | { name: "dashboard" }
  | { name: "workspace"; companyId: string }
  | { name: "projects" }
  | { name: "settings" };

type DashboardFilter = CompanyStatus | "all";

type DashboardSort = "interview_date" | "progress" | "importance";

interface AppStateContextValue {
  hydrated: boolean;
  persistenceKind: "tauri_file" | "browser_local";
  data: AppData;
  profile: ResumeProfile;
  settings: AppSettings;
  route: AppRoute;
  navigate: (route: AppRoute) => void;
  dashboardFilter: DashboardFilter;
  setDashboardFilter: (f: DashboardFilter) => void;
  dashboardSort: DashboardSort;
  setDashboardSort: (s: DashboardSort) => void;
  updateProfile: (patch: Partial<ResumeProfile>) => void;
  updateSettings: (patch: Partial<AppSettings>) => void;
  createCompany: (draft: Omit<CompanyPrep, "id" | "createdAt" | "updatedAt" | "progress">) => void;
  updateCompany: (id: string, patch: Partial<CompanyPrep>) => void;
  deleteCompany: (id: string) => void;
  addQuestion: (companyId: string, partial?: Partial<Question>) => void;
  updateQuestion: (id: string, patch: Partial<Question>) => void;
  deleteQuestion: (id: string) => void;
  upsertProjectSnapshot: (project: ProjectSnapshot) => void;
  deleteProjectSnapshot: (id: string) => void;
  importProjectSnapshotsJson: (jsonText: string) => { imported: number; error?: string };
  refreshRecommendations: (companyId: string) => Promise<void>;
  resetToSampleData: () => Promise<void>;
  exportFullStoreJson: () => string;
  importFullStoreJson: (jsonText: string) => { ok: true } | { ok: false; error: string };
  runAi: (task: AiTask) => Promise<AiResult>;
  isAiConfigured: boolean;
  aiGlobalBusy: boolean;
  aiGlobalError: string | null;
  clearAiGlobalError: () => void;
  generateFullPrep: (companyId: string) => Promise<{ ok: true } | { ok: false; error: string }>;
  regenerateCompanySnapshot: (
    companyId: string,
  ) => Promise<{ ok: true } | { ok: false; error: string }>;
  regenerateRoleSnapshot: (companyId: string) => Promise<{ ok: true } | { ok: false; error: string }>;
  regenerateAiInterviewQuestions: (
    companyId: string,
  ) => Promise<{ ok: true } | { ok: false; error: string }>;
  regenerateAiDraftAnswers: (companyId: string) => Promise<{ ok: true } | { ok: false; error: string }>;
  regenerateQuestionDraft: (
    companyId: string,
    questionId: string,
  ) => Promise<{ ok: true } | { ok: false; error: string }>;
  polishQuestionWithAi: (
    companyId: string,
    questionId: string,
  ) => Promise<{ ok: true } | { ok: false; error: string }>;
}

const AppStateContext = createContext<AppStateContextValue | null>(null);

function importanceRank(v: CompanyPrep["importance"]): number {
  switch (v) {
    case "high":
      return 3;
    case "medium":
      return 2;
    default:
      return 1;
  }
}

export function AppStateProvider({ children }: { children: ReactNode }) {
  const persistence = useMemo(() => createPersistence(), []);
  const [hydrated, setHydrated] = useState(false);
  const [root, setRoot] = useState<PersistedRoot | null>(null);
  const rootRef = useRef<PersistedRoot | null>(null);
  const [route, setRoute] = useState<AppRoute>({ name: "dashboard" });
  const [dashboardFilter, setDashboardFilter] = useState<DashboardFilter>("all");
  const [dashboardSort, setDashboardSort] =
    useState<DashboardSort>("interview_date");
  const [aiGlobalBusy, setAiGlobalBusy] = useState(false);
  const [aiGlobalError, setAiGlobalError] = useState<string | null>(null);

  useEffect(() => {
    rootRef.current = root;
  }, [root]);

  useEffect(() => {
    let cancelled = false;
    void persistence
      .load()
      .then((loaded) => {
        if (cancelled) return;
        setRoot({ ...loaded, app: applyProgressToApp(normalizeAppData(loaded.app)) });
        setHydrated(true);
      })
      .catch(() => {
        if (cancelled) return;
        const fresh = defaultPersistedRoot();
        setRoot({ ...fresh, app: applyProgressToApp(fresh.app) });
        setHydrated(true);
      });
    return () => {
      cancelled = true;
    };
  }, [persistence]);

  useEffect(() => {
    if (!hydrated || !root) return;
    const handle = window.setTimeout(() => {
      void persistence.save(root).catch(() => {});
    }, 400);
    return () => window.clearTimeout(handle);
  }, [hydrated, root, persistence]);

  const commitApp = useCallback((nextApp: AppData) => {
    setRoot((r) => (r ? { ...r, app: applyProgressToApp(nextApp) } : r));
  }, []);

  const updateProfile = useCallback((patch: Partial<ResumeProfile>) => {
    setRoot((r) => (r ? { ...r, profile: { ...r.profile, ...patch } } : r));
  }, []);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setRoot((r) => (r ? { ...r, settings: { ...r.settings, ...patch } } : r));
  }, []);

  const createCompany = useCallback(
    (draft: Omit<CompanyPrep, "id" | "createdAt" | "updatedAt" | "progress">) => {
      const r = rootRef.current;
      if (!r) return;
      const ts = new Date().toISOString();
      const id = newId("co");
      const company: CompanyPrep = {
        ...draft,
        id,
        createdAt: ts,
        updatedAt: ts,
        progress: 0,
      };
      const nextApp: AppData = {
        ...r.app,
        companies: [...r.app.companies, company],
        recommendations: [
          ...r.app.recommendations,
          ...buildRecommendationsForCompany(company, r.app.projectSnapshots, r.profile),
        ],
      };
      commitApp(nextApp);
      setRoute({ name: "workspace", companyId: id });
    },
    [commitApp],
  );

  const updateCompany = useCallback(
    (id: string, patch: Partial<CompanyPrep>) => {
      const r = rootRef.current;
      if (!r) return;
      const ts = new Date().toISOString();
      const nextCompanies = r.app.companies.map((c) =>
        c.id === id ? { ...c, ...patch, updatedAt: ts } : c,
      );
      let nextRecs = r.app.recommendations;
      const changed = ["roleTitle", "jobDescription", "companyNotes", "companyName"].some(
        (k) => k in patch,
      );
      if (changed) {
        const company = nextCompanies.find((c) => c.id === id);
        if (company) {
          nextRecs = [
            ...r.app.recommendations.filter((rec) => rec.companyPrepId !== id),
            ...buildRecommendationsForCompany(company, r.app.projectSnapshots, r.profile),
          ];
        }
      }
      commitApp({ ...r.app, companies: nextCompanies, recommendations: nextRecs });
    },
    [commitApp],
  );

  const deleteCompany = useCallback(
    (companyId: string) => {
      const r = rootRef.current;
      if (!r) return;
      commitApp({
        ...r.app,
        companies: r.app.companies.filter((c) => c.id !== companyId),
        questions: r.app.questions.filter((q) => q.companyPrepId !== companyId),
        recommendations: r.app.recommendations.filter((rec) => rec.companyPrepId !== companyId),
      });
      setRoute((prev) =>
        prev.name === "workspace" && prev.companyId === companyId
          ? { name: "dashboard" }
          : prev,
      );
    },
    [commitApp],
  );

  const addQuestion = useCallback(
    (companyId: string, partial?: Partial<Question>): string | null => {
      const r = rootRef.current;
      if (!r) return null;
      const id = newId("q");
      const q: Question = {
        id,
        companyPrepId: companyId,
        text: partial?.text ?? "New question",
        category: partial?.category ?? "behavioral",
        importance: partial?.importance ?? "medium",
        status: partial?.status ?? "not_started",
        linkedProjectId: partial?.linkedProjectId ?? null,
        roughAnswer: partial?.roughAnswer ?? "",
        polishedAnswer: partial?.polishedAnswer ?? "",
        notes: partial?.notes ?? "",
        textOrigin: partial?.textOrigin ?? "user",
        roughAnswerOrigin: partial?.roughAnswerOrigin ?? "user",
        polishedAnswerOrigin: partial?.polishedAnswerOrigin ?? "user",
      };
      commitApp({ ...r.app, questions: [...r.app.questions, q] });
      return id;
    },
    [commitApp],
  );

  const updateQuestion = useCallback(
    (id: string, patch: Partial<Question>) => {
      const r = rootRef.current;
      if (!r) return;
      commitApp({
        ...r.app,
        questions: r.app.questions.map((q) => (q.id === id ? { ...q, ...patch } : q)),
      });
    },
    [commitApp],
  );

  const deleteQuestion = useCallback(
    (id: string) => {
      const r = rootRef.current;
      if (!r) return;
      commitApp({ ...r.app, questions: r.app.questions.filter((q) => q.id !== id) });
    },
    [commitApp],
  );

  const upsertProjectSnapshot = useCallback(
    (project: ProjectSnapshot) => {
      const r = rootRef.current;
      if (!r) return;
      const idx = r.app.projectSnapshots.findIndex((p) => p.id === project.id);
      const nextSnaps =
        idx === -1
          ? [...r.app.projectSnapshots, project]
          : r.app.projectSnapshots.map((p, i) => (i === idx ? project : p));
      const recommendations = r.app.companies.flatMap((c) =>
        buildRecommendationsForCompany(c, nextSnaps, r.profile),
      );
      commitApp({ ...r.app, projectSnapshots: nextSnaps, recommendations });
    },
    [commitApp],
  );

  const deleteProjectSnapshot = useCallback(
    (id: string) => {
      const r = rootRef.current;
      if (!r) return;
      const nextSnaps = r.app.projectSnapshots.filter((p) => p.id !== id);
      const recommendations = r.app.companies.flatMap((c) =>
        buildRecommendationsForCompany(c, nextSnaps, r.profile),
      );
      commitApp({
        ...r.app,
        projectSnapshots: nextSnaps,
        recommendations,
        questions: r.app.questions.map((q) =>
          q.linkedProjectId === id ? { ...q, linkedProjectId: null } : q,
        ),
      });
    },
    [commitApp],
  );

  const importProjectSnapshotsJson = useCallback(
    (jsonText: string): { imported: number; error?: string } => {
      const r = rootRef.current;
      if (!r) return { imported: 0, error: "Not ready." };
      try {
        const parsed = JSON.parse(jsonText) as unknown;
        if (!Array.isArray(parsed)) {
          return { imported: 0, error: "JSON must be an array of projects." };
        }
        const incoming = parsed as ProjectSnapshot[];
        const byId = new Map(r.app.projectSnapshots.map((p) => [p.id, p]));
        for (const p of incoming) {
          if (!p || typeof p.id !== "string" || typeof p.title !== "string") {
            return { imported: 0, error: "Each project needs at least id and title." };
          }
          byId.set(p.id, {
            id: p.id,
            title: p.title,
            shortDescription: p.shortDescription ?? "",
            goals: Array.isArray(p.goals) ? p.goals : [],
            features: Array.isArray(p.features) ? p.features : [],
            techStack: Array.isArray(p.techStack) ? p.techStack : [],
            challenges: Array.isArray(p.challenges) ? p.challenges : [],
            outcomes: Array.isArray(p.outcomes) ? p.outcomes : [],
            lessons: Array.isArray(p.lessons) ? p.lessons : [],
            tags: Array.isArray(p.tags) ? p.tags : [],
          });
        }
        const projectSnapshots = Array.from(byId.values());
        const recommendations = r.app.companies.flatMap((c) =>
          buildRecommendationsForCompany(c, projectSnapshots, r.profile),
        );
        commitApp({ ...r.app, projectSnapshots, recommendations });
        return { imported: incoming.length };
      } catch {
        return { imported: 0, error: "Could not parse JSON." };
      }
    },
    [commitApp],
  );

  const refreshRecommendations = useCallback(async (companyId: string) => {
    const r = rootRef.current;
    if (!r) return;
    const company = r.app.companies.find((c) => c.id === companyId);
    if (!company) return;
    setAiGlobalBusy(true);
    setAiGlobalError(null);
    try {
      let recs: ProjectRecommendation[];
      if (isOpenAiConfigured(r.settings)) {
        recs = await buildRecommendationsWithOpenAi({
          company,
          snapshots: r.app.projectSnapshots,
          profile: r.profile,
          settings: r.settings,
        });
      } else {
        recs = buildRecommendationsForCompany(company, r.app.projectSnapshots, r.profile);
      }
      setRoot((cur) => {
        if (!cur) return cur;
        const filtered = cur.app.recommendations.filter((x) => x.companyPrepId !== companyId);
        const nextApp = { ...cur.app, recommendations: [...filtered, ...recs] };
        return { ...cur, app: applyProgressToApp(nextApp) };
      });
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Could not refresh recommendations.";
      setAiGlobalError(msg);
      const recs = buildRecommendationsForCompany(company, r.app.projectSnapshots, r.profile);
      setRoot((cur) => {
        if (!cur) return cur;
        const filtered = cur.app.recommendations.filter((x) => x.companyPrepId !== companyId);
        const nextApp = { ...cur.app, recommendations: [...filtered, ...recs] };
        return { ...cur, app: applyProgressToApp(nextApp) };
      });
    } finally {
      setAiGlobalBusy(false);
    }
  }, []);

  const resetToSampleData = useCallback(async () => {
    await persistence.clear();
    const fresh = defaultPersistedRoot();
    const normalized = { ...fresh, app: applyProgressToApp(fresh.app) };
    setRoot(normalized);
    setRoute({ name: "dashboard" });
    await persistence.save(normalized).catch(() => {});
  }, [persistence]);

  const exportFullStoreJson = useCallback(() => {
    const r = rootRef.current;
    if (!r) return serializePersistedRoot(defaultPersistedRoot());
    return serializePersistedRoot(r);
  }, []);

  const importFullStoreJson = useCallback(
    (jsonText: string): { ok: true } | { ok: false; error: string } => {
      const parsed = parsePersistedRootJson(jsonText);
      if (!parsed) return { ok: false, error: "Invalid store JSON." };
      setRoot({
        ...parsed,
        app: applyProgressToApp(normalizeAppData(parsed.app)),
      });
      return { ok: true };
    },
    [],
  );

  const runAi = useCallback(async (task: AiTask): Promise<AiResult> => {
    const r = rootRef.current;
    if (!r) {
      return { ok: false, error: "App data not loaded yet.", usedMock: true };
    }
    return runAiTask(task, {
      settings: r.settings,
      profile: r.profile,
      snapshots: r.app.projectSnapshots,
    });
  }, []);

  const prepProjectsForAi = useCallback((snaps: ProjectSnapshot[]) => {
    return selectRelevantSnapshotsForPrompt({ snapshots: snaps, linkedId: null, maxExtra: 10 });
  }, []);

  const getAiRunContext = useCallback((): AiRunContext | null => {
    const r = rootRef.current;
    if (!r) return null;
    return {
      settings: r.settings,
      profile: r.profile,
      snapshots: r.app.projectSnapshots,
    };
  }, []);

  const generateFullPrep = useCallback(async (companyId: string) => {
    const ctx = getAiRunContext();
    const r = rootRef.current;
    if (!ctx || !r) return { ok: false as const, error: "App data not loaded yet." };
    const company = r.app.companies.find((c) => c.id === companyId);
    if (!company) return { ok: false as const, error: "Company not found." };

    try {
      const projects = prepProjectsForAi(r.app.projectSnapshots);

      const ci = await generateCompanyInsights(ctx, company, projects);
      if (!ci.ok) return { ok: false as const, error: ci.error };

      const ri = await generateRoleInsights(ctx, company, projects);
      if (!ri.ok) return { ok: false as const, error: ri.error };

      const pr = await generateProjectRecommendations(ctx, company);
      if (!pr.ok) return { ok: false as const, error: pr.error };

      const iq = await generateInterviewQuestions(ctx, company, projects, 10);
      if (!iq.ok) return { ok: false as const, error: iq.error };

      const ts = new Date().toISOString();
      const freshQuestions: Question[] = iq.data.map((d) => ({
        id: newId("q"),
        companyPrepId: companyId,
        text: d.text,
        category: d.category,
        importance: d.importance,
        status: "drafted",
        linkedProjectId: null,
        roughAnswer: "",
        polishedAnswer: "",
        notes: "",
        textOrigin: "ai",
        roughAnswerOrigin: "user",
      }));

      const da = await generateDraftAnswers(ctx, company, projects, freshQuestions);
      if (!da.ok) {
        setRoot((cur) => {
          if (!cur) return cur;
          const filteredRecs = cur.app.recommendations.filter((x) => x.companyPrepId !== companyId);
          const nextApp: AppData = {
            ...cur.app,
            companies: cur.app.companies.map((c) =>
              c.id === companyId
                ? {
                    ...c,
                    companySnapshotNotes: ci.data.notes,
                    companySnapshotOrigin: "ai",
                    roleSnapshotNotes: ri.data.notes,
                    roleSnapshotOrigin: "ai",
                    updatedAt: ts,
                  }
                : c,
            ),
            recommendations: [...filteredRecs, ...pr.data],
          };
          return { ...cur, app: applyProgressToApp(nextApp) };
        });
        return { ok: false as const, error: da.error };
      }

      const draftById = new Map(da.data.map((r) => [r.questionId, r]));
      const questionsToSave: Question[] = freshQuestions.map((q) => {
        const row = draftById.get(q.id);
        return row ? applyGeneratedAnswerRow(q, row) : q;
      });

      setRoot((cur) => {
        if (!cur) return cur;
        const filteredRecs = cur.app.recommendations.filter((x) => x.companyPrepId !== companyId);
        const nextApp: AppData = {
          ...cur.app,
          companies: cur.app.companies.map((c) =>
            c.id === companyId
              ? {
                  ...c,
                  companySnapshotNotes: ci.data.notes,
                  companySnapshotOrigin: "ai",
                  roleSnapshotNotes: ri.data.notes,
                  roleSnapshotOrigin: "ai",
                  updatedAt: ts,
                }
              : c,
          ),
          recommendations: [...filteredRecs, ...pr.data],
          questions: [...cur.app.questions, ...questionsToSave],
        };
        return { ...cur, app: applyProgressToApp(nextApp) };
      });
      return { ok: true as const };
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Full prep failed.";
      return { ok: false as const, error: msg };
    }
  }, [getAiRunContext, prepProjectsForAi]);

  const regenerateCompanySnapshot = useCallback(async (companyId: string) => {
    const ctx = getAiRunContext();
    const r = rootRef.current;
    if (!ctx || !r) return { ok: false as const, error: "App data not loaded yet." };
    const company = r.app.companies.find((c) => c.id === companyId);
    if (!company) return { ok: false as const, error: "Company not found." };
    const projects = prepProjectsForAi(r.app.projectSnapshots);
    const ci = await generateCompanyInsights(ctx, company, projects);
    if (!ci.ok) return { ok: false as const, error: ci.error };
    const ts = new Date().toISOString();
    setRoot((cur) => {
      if (!cur) return cur;
      const nextApp: AppData = {
        ...cur.app,
        companies: cur.app.companies.map((c) =>
          c.id === companyId
            ? { ...c, companySnapshotNotes: ci.data.notes, companySnapshotOrigin: "ai", updatedAt: ts }
            : c,
        ),
      };
      return { ...cur, app: applyProgressToApp(nextApp) };
    });
    return { ok: true as const };
  }, [getAiRunContext, prepProjectsForAi]);

  const regenerateRoleSnapshot = useCallback(async (companyId: string) => {
    const ctx = getAiRunContext();
    const r = rootRef.current;
    if (!ctx || !r) return { ok: false as const, error: "App data not loaded yet." };
    const company = r.app.companies.find((c) => c.id === companyId);
    if (!company) return { ok: false as const, error: "Company not found." };
    const projects = prepProjectsForAi(r.app.projectSnapshots);
    const ri = await generateRoleInsights(ctx, company, projects);
    if (!ri.ok) return { ok: false as const, error: ri.error };
    const ts = new Date().toISOString();
    setRoot((cur) => {
      if (!cur) return cur;
      const nextApp: AppData = {
        ...cur.app,
        companies: cur.app.companies.map((c) =>
          c.id === companyId
            ? { ...c, roleSnapshotNotes: ri.data.notes, roleSnapshotOrigin: "ai", updatedAt: ts }
            : c,
        ),
      };
      return { ...cur, app: applyProgressToApp(nextApp) };
    });
    return { ok: true as const };
  }, [getAiRunContext, prepProjectsForAi]);

  const regenerateAiInterviewQuestions = useCallback(async (companyId: string) => {
    const ctx = getAiRunContext();
    const r = rootRef.current;
    if (!ctx || !r) return { ok: false as const, error: "App data not loaded yet." };
    const company = r.app.companies.find((c) => c.id === companyId);
    if (!company) return { ok: false as const, error: "Company not found." };
    const projects = prepProjectsForAi(r.app.projectSnapshots);
    const iq = await generateInterviewQuestions(ctx, company, projects, 10);
    if (!iq.ok) return { ok: false as const, error: iq.error };

    const ts = new Date().toISOString();
    const added: Question[] = iq.data.map((d) => ({
      id: newId("q"),
      companyPrepId: companyId,
      text: d.text,
      category: d.category,
      importance: d.importance,
      status: "drafted",
      linkedProjectId: null,
      roughAnswer: "",
      polishedAnswer: "",
      notes: "",
      textOrigin: "ai",
      roughAnswerOrigin: "user",
    }));

    const da = await generateDraftAnswers(ctx, company, projects, added);
    if (!da.ok) return { ok: false as const, error: da.error };
    const draftById = new Map(da.data.map((r) => [r.questionId, r]));
    const addedWithDrafts: Question[] = added.map((q) => {
      const row = draftById.get(q.id);
      return row ? applyGeneratedAnswerRow(q, row) : q;
    });

    setRoot((cur) => {
      if (!cur) return cur;
      const kept = cur.app.questions.filter(
        (q) => !(q.companyPrepId === companyId && q.textOrigin === "ai"),
      );
      const nextApp: AppData = {
        ...cur.app,
        questions: [...kept, ...addedWithDrafts],
        companies: cur.app.companies.map((c) =>
          c.id === companyId ? { ...c, updatedAt: ts } : c,
        ),
      };
      return { ...cur, app: applyProgressToApp(nextApp) };
    });
    return { ok: true as const };
  }, [getAiRunContext, prepProjectsForAi]);

  const regenerateAiDraftAnswers = useCallback(async (companyId: string) => {
    const ctx = getAiRunContext();
    const r = rootRef.current;
    if (!ctx || !r) return { ok: false as const, error: "App data not loaded yet." };
    const company = r.app.companies.find((c) => c.id === companyId);
    if (!company) return { ok: false as const, error: "Company not found." };
    const projects = prepProjectsForAi(r.app.projectSnapshots);
    const targets = r.app.questions.filter(
      (q) =>
        q.companyPrepId === companyId &&
        q.category !== "questions_to_ask" &&
        (q.textOrigin === "ai" || q.roughAnswerOrigin === "ai"),
    );
    if (targets.length === 0) {
      return { ok: false as const, error: "No AI-tagged questions to refresh drafts for." };
    }
    const da = await generateDraftAnswers(ctx, company, projects, targets);
    if (!da.ok) return { ok: false as const, error: da.error };
    const draftById = new Map(da.data.map((r) => [r.questionId, r]));
    const targetIds = new Set(targets.map((t) => t.id));
    setRoot((cur) => {
      if (!cur) return cur;
      const nextQuestions = cur.app.questions.map((q) => {
        if (!targetIds.has(q.id)) return q;
        const row = draftById.get(q.id);
        if (!row) return q;
        return applyGeneratedAnswerRow(q, row);
      });
      return { ...cur, app: applyProgressToApp({ ...cur.app, questions: nextQuestions }) };
    });
    return { ok: true as const };
  }, [getAiRunContext, prepProjectsForAi]);

  const regenerateQuestionDraft = useCallback(async (companyId: string, questionId: string) => {
    const ctx = getAiRunContext();
    const r = rootRef.current;
    if (!ctx || !r) return { ok: false as const, error: "App data not loaded yet." };
    const company = r.app.companies.find((c) => c.id === companyId);
    const q = r.app.questions.find((x) => x.id === questionId);
    if (!company || !q || q.companyPrepId !== companyId) {
      return { ok: false as const, error: "Question not found." };
    }
    const projects = prepProjectsForAi(r.app.projectSnapshots);
    const da = await generateDraftAnswers(ctx, company, projects, [q]);
    if (!da.ok) return { ok: false as const, error: da.error };
    const row = da.data[0];
    if (!row?.roughDraft.trim()) return { ok: false as const, error: "No draft returned." };
    const next = applyGeneratedAnswerRow(q, row);
    updateQuestion(questionId, {
      roughAnswer: next.roughAnswer,
      polishedAnswer: next.polishedAnswer,
      notes: next.notes,
      status: next.status,
      roughAnswerOrigin: next.roughAnswerOrigin,
      polishedAnswerOrigin: next.polishedAnswerOrigin,
    });
    return { ok: true as const };
  }, [getAiRunContext, prepProjectsForAi, updateQuestion]);

  const polishQuestionWithAi = useCallback(
    async (companyId: string, questionId: string) => {
      const ctx = getAiRunContext();
      const r = rootRef.current;
      if (!ctx || !r) return { ok: false as const, error: "App data not loaded yet." };
      const company = r.app.companies.find((c) => c.id === companyId);
      const q = r.app.questions.find((x) => x.id === questionId);
      if (!company || !q || q.companyPrepId !== companyId) {
        return { ok: false as const, error: "Question not found." };
      }
      if (!q.roughAnswer.trim()) {
        return { ok: false as const, error: "Add a rough answer first." };
      }
      const res = await polishInterviewAnswerFromRough(ctx, company, q);
      if (!res.ok) return { ok: false as const, error: res.error };
      const tips = res.data.speakingTips;
      const nextNotes =
        tips.length > 0 ? mergeSpeakingTipsIntoNotes(q.notes, tips) : q.notes;
      const hasPolished = res.data.polishedAnswer.trim().length > 0;
      updateQuestion(questionId, {
        polishedAnswer: res.data.polishedAnswer,
        polishedAnswerOrigin: hasPolished ? "ai" : (q.polishedAnswerOrigin ?? "user"),
        notes: nextNotes,
        status:
          q.roughAnswer.trim() && hasPolished ? "polished" : q.roughAnswer.trim() ? "drafted" : "not_started",
      });
      return { ok: true as const };
    },
    [getAiRunContext, updateQuestion],
  );

  const clearAiGlobalError = useCallback(() => setAiGlobalError(null), []);

  const data = root?.app ?? buildSeedData();
  const profile = root?.profile ?? defaultPersistedRoot().profile;
  const settings = root?.settings ?? defaultPersistedRoot().settings;

  const value = useMemo<AppStateContextValue>(
    () => ({
      hydrated,
      persistenceKind: persistence.kind,
      data,
      profile,
      settings,
      route,
      navigate: setRoute,
      dashboardFilter,
      setDashboardFilter,
      dashboardSort,
      setDashboardSort,
      updateProfile,
      updateSettings,
      createCompany,
      updateCompany,
      deleteCompany,
      addQuestion,
      updateQuestion,
      deleteQuestion,
      upsertProjectSnapshot,
      deleteProjectSnapshot,
      importProjectSnapshotsJson,
      refreshRecommendations,
      resetToSampleData,
      exportFullStoreJson,
      importFullStoreJson,
      runAi,
      generateFullPrep,
      regenerateCompanySnapshot,
      regenerateRoleSnapshot,
      regenerateAiInterviewQuestions,
      regenerateAiDraftAnswers,
      regenerateQuestionDraft,
      polishQuestionWithAi,
      isAiConfigured: isOpenAiConfigured(settings),
      aiGlobalBusy,
      aiGlobalError,
      clearAiGlobalError,
    }),
    [
      hydrated,
      persistence.kind,
      data,
      profile,
      settings,
      route,
      dashboardFilter,
      dashboardSort,
      updateProfile,
      updateSettings,
      createCompany,
      updateCompany,
      deleteCompany,
      addQuestion,
      updateQuestion,
      deleteQuestion,
      upsertProjectSnapshot,
      deleteProjectSnapshot,
      importProjectSnapshotsJson,
      refreshRecommendations,
      resetToSampleData,
      exportFullStoreJson,
      importFullStoreJson,
      runAi,
      generateFullPrep,
      regenerateCompanySnapshot,
      regenerateRoleSnapshot,
      regenerateAiInterviewQuestions,
      regenerateAiDraftAnswers,
      regenerateQuestionDraft,
      polishQuestionWithAi,
      aiGlobalBusy,
      aiGlobalError,
      clearAiGlobalError,
    ],
  );

  if (!hydrated || !root) {
    return (
      <div className="flex h-full min-h-[50vh] flex-col items-center justify-center gap-3 bg-slate-50 text-slate-700">
        <div className="text-sm font-semibold">Loading your prep workspace…</div>
        <div className="h-2 w-48 overflow-hidden rounded-full bg-slate-200">
          <div className="h-full w-1/2 animate-pulse rounded-full bg-indigo-500" />
        </div>
      </div>
    );
  }

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
}

export function useAppState() {
  const ctx = useContext(AppStateContext);
  if (!ctx) {
    throw new Error("useAppState must be used within AppStateProvider");
  }
  return ctx;
}

export function useFilteredCompanies() {
  const { data, dashboardFilter, dashboardSort } = useAppState();

  return useMemo(() => {
    let list = [...data.companies];
    if (dashboardFilter !== "all") {
      list = list.filter((c) => c.status === dashboardFilter);
    }
    list.sort((a, b) => {
      if (dashboardSort === "progress") {
        return b.progress - a.progress;
      }
      if (dashboardSort === "importance") {
        return importanceRank(b.importance) - importanceRank(a.importance);
      }
      const da = a.interviewDate ? Date.parse(a.interviewDate) : Infinity;
      const db = b.interviewDate ? Date.parse(b.interviewDate) : Infinity;
      if (da !== db) return da - db;
      return a.companyName.localeCompare(b.companyName);
    });
    return list;
  }, [data.companies, dashboardFilter, dashboardSort]);
}

export const QUESTION_CATEGORY_LABEL: Record<QuestionCategory, string> = {
  about_me: "About Me",
  why_company: "Why This Company",
  why_role: "Why This Role",
  behavioral: "Behavioral",
  technical: "Technical",
  project_based: "Project-Based",
  questions_to_ask: "Questions To Ask Them",
  weak_spots: "Weak Spots",
  company_specific: "Company-Specific",
};

export const STATUS_LABEL: Record<CompanyStatus, string> = {
  not_started: "Not Started",
  in_progress: "In Progress",
  ready: "Ready",
  done: "Done",
};

export const QUESTION_STATUS_LABEL: Record<QuestionStatus, string> = {
  not_started: "Not Started",
  drafted: "Drafted",
  polished: "Polished",
};

export const IMPORTANCE_LABEL: Record<QuestionImportance, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
};
