import { buildSeedData } from "../data/seed";
import type { AppData, AppSettings, PersistedRoot, ResumeProfile } from "../types";

/** Ensures new optional fields exist after schema changes. */
export function normalizeAppData(app: AppData): AppData {
  return {
    ...app,
    companies: app.companies.map((c) => ({
      ...c,
      companySnapshotOrigin: c.companySnapshotOrigin ?? "user",
      roleSnapshotOrigin: c.roleSnapshotOrigin ?? "user",
    })),
    questions: app.questions.map((q) => ({
      ...q,
      textOrigin: q.textOrigin ?? "user",
      roughAnswerOrigin: q.roughAnswerOrigin ?? "user",
      polishedAnswerOrigin: q.polishedAnswerOrigin ?? "user",
    })),
  };
}

const LEGACY_APPDATA_KEY = "interview-prep-studio.v1";
const BROWSER_ROOT_KEY = "interview-prep-studio.root.v2";

export const DEFAULT_OPENAI_MODEL = "gpt-4.1-mini";

export function defaultSettings(): AppSettings {
  return {
    openaiApiKey: "",
    openaiModel: DEFAULT_OPENAI_MODEL,
    openaiLastTestAt: null,
    openaiLastTestOk: null,
  };
}

export function emptyProfile(): ResumeProfile {
  return {
    resumeText: "",
    shortBio: "",
    strengths: [],
    experienceSummary: "",
    targetRoles: [],
    interests: [],
  };
}

export function defaultPersistedRoot(): PersistedRoot {
  const app = normalizeAppData(buildSeedData());
  return {
    formatVersion: 2,
    savedAt: null,
    app,
    profile: emptyProfile(),
    settings: defaultSettings(),
  };
}

function isAppData(value: unknown): value is AppData {
  if (!value || typeof value !== "object") return false;
  const v = value as AppData;
  return (
    v.version === 1 &&
    Array.isArray(v.companies) &&
    Array.isArray(v.questions) &&
    Array.isArray(v.projectSnapshots) &&
    Array.isArray(v.recommendations)
  );
}

function normalizeProfile(raw: unknown): ResumeProfile {
  const base = emptyProfile();
  if (!raw || typeof raw !== "object") return base;
  const p = raw as Record<string, unknown>;
  return {
    resumeText: typeof p.resumeText === "string" ? p.resumeText : "",
    shortBio: typeof p.shortBio === "string" ? p.shortBio : "",
    strengths: Array.isArray(p.strengths)
      ? p.strengths.filter((x): x is string => typeof x === "string")
      : [],
    experienceSummary:
      typeof p.experienceSummary === "string" ? p.experienceSummary : "",
    targetRoles: Array.isArray(p.targetRoles)
      ? p.targetRoles.filter((x): x is string => typeof x === "string")
      : [],
    interests: Array.isArray(p.interests)
      ? p.interests.filter((x): x is string => typeof x === "string")
      : [],
  };
}

function normalizeSettings(raw: unknown): AppSettings {
  const base = defaultSettings();
  if (!raw || typeof raw !== "object") return base;
  const s = raw as Record<string, unknown>;
  return {
    openaiApiKey: typeof s.openaiApiKey === "string" ? s.openaiApiKey : "",
    openaiModel:
      typeof s.openaiModel === "string" && s.openaiModel.trim()
        ? s.openaiModel
        : DEFAULT_OPENAI_MODEL,
    openaiLastTestAt:
      typeof s.openaiLastTestAt === "string" || s.openaiLastTestAt === null
        ? (s.openaiLastTestAt as string | null)
        : null,
    openaiLastTestOk:
      typeof s.openaiLastTestOk === "boolean" || s.openaiLastTestOk === null
        ? (s.openaiLastTestOk as boolean | null)
        : null,
  };
}

export function parsePersistedRootJson(text: string): PersistedRoot | null {
  try {
    const parsed = JSON.parse(text) as unknown;
    if (!parsed || typeof parsed !== "object") return null;
    const obj = parsed as Record<string, unknown>;
    if (obj.formatVersion === 2 && isAppData(obj.app)) {
      return {
        formatVersion: 2,
        savedAt: typeof obj.savedAt === "string" ? obj.savedAt : null,
        app: normalizeAppData(obj.app),
        profile: normalizeProfile(obj.profile),
        settings: normalizeSettings(obj.settings),
      };
    }
  } catch {
    return null;
  }
  return null;
}

export function serializePersistedRoot(root: PersistedRoot): string {
  const toSave: PersistedRoot = {
    ...root,
    savedAt: new Date().toISOString(),
  };
  return JSON.stringify(toSave, null, 2);
}

export function migrateLegacyLocalStorage(): PersistedRoot | null {
  if (typeof window === "undefined") return null;
  const raw = window.localStorage.getItem(LEGACY_APPDATA_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!isAppData(parsed)) return null;
    const root: PersistedRoot = {
      formatVersion: 2,
      savedAt: null,
      app: normalizeAppData(parsed),
      profile: emptyProfile(),
      settings: defaultSettings(),
    };
    window.localStorage.removeItem(LEGACY_APPDATA_KEY);
    return root;
  } catch {
    return null;
  }
}

export function browserLoadRoot(): PersistedRoot | null {
  if (typeof window === "undefined") return null;
  const raw = window.localStorage.getItem(BROWSER_ROOT_KEY);
  if (!raw) return null;
  return parsePersistedRootJson(raw);
}

export function browserSaveRoot(root: PersistedRoot): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(BROWSER_ROOT_KEY, serializePersistedRoot(root));
}

export function browserClearRoot(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(BROWSER_ROOT_KEY);
  window.localStorage.removeItem(LEGACY_APPDATA_KEY);
}

export function isTauriRuntime(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}
