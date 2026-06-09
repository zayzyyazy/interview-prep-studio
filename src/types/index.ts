export type CompanyStatus = "not_started" | "in_progress" | "ready" | "done";

export type CompanyImportance = "low" | "medium" | "high";

export type QuestionCategory =
  | "about_me"
  | "why_company"
  | "why_role"
  | "behavioral"
  | "technical"
  | "project_based"
  | "questions_to_ask"
  | "weak_spots"
  | "company_specific";

export type QuestionImportance = "low" | "medium" | "high";

export type QuestionStatus = "not_started" | "drafted" | "polished";

/** Whether AI or the user last wrote this field (used for overwrite protection). */
export type ContentOrigin = "ai" | "user";

export type WorkspaceSectionId =
  | "overview"
  | "company_snapshot"
  | "role_snapshot"
  | "my_story"
  | "relevant_projects"
  | "behavioral"
  | "technical"
  | "company_specific"
  | "ask_them"
  | "weak_spots"
  | "draft_answers"
  | "polished_answers"
  | "practice";

/** Last OpenAI connectivity check (Settings UI). */
export type AiProviderStatus = "not_configured" | "configured" | "test_ok" | "test_failed";

export interface AppSettings {
  /** Stored only in local desktop JSON; never log or print. */
  openaiApiKey: string;
  openaiModel: string;
  openaiLastTestAt: string | null;
  openaiLastTestOk: boolean | null;
}

export interface ResumeProfile {
  resumeText: string;
  shortBio: string;
  strengths: string[];
  experienceSummary: string;
  targetRoles: string[];
  interests: string[];
}

export interface StorageMetadata {
  savedAt: string | null;
  persistence: "tauri_file" | "browser_local" | "none";
}

export interface CompanyPrep {
  id: string;
  companyName: string;
  roleTitle: string;
  jobDescription: string;
  companyNotes: string;
  interviewDate: string | null;
  status: CompanyStatus;
  importance: CompanyImportance;
  progress: number;
  createdAt: string;
  updatedAt: string;
  aiSummaryPlaceholder: string;
  likelyInterviewThemes: string[];
  myStoryDraft: string;
  companySnapshotNotes: string;
  roleSnapshotNotes: string;
  practiceNotes: string;
  /** Who last wrote company snapshot notes. */
  companySnapshotOrigin?: ContentOrigin;
  /** Who last wrote role snapshot notes. */
  roleSnapshotOrigin?: ContentOrigin;
}

export interface ProjectSnapshot {
  id: string;
  title: string;
  shortDescription: string;
  goals: string[];
  features: string[];
  techStack: string[];
  challenges: string[];
  outcomes: string[];
  lessons: string[];
  tags: string[];
}

export interface Question {
  id: string;
  companyPrepId: string;
  text: string;
  category: QuestionCategory;
  importance: QuestionImportance;
  status: QuestionStatus;
  linkedProjectId: string | null;
  roughAnswer: string;
  polishedAnswer: string;
  notes: string;
  /** Who last wrote the question text. */
  textOrigin?: ContentOrigin;
  /** Who last wrote the rough answer draft. */
  roughAnswerOrigin?: ContentOrigin;
  /** Who last wrote the polished answer. */
  polishedAnswerOrigin?: ContentOrigin;
}

export interface ProjectRecommendation {
  id: string;
  companyPrepId: string;
  projectId: string;
  relevanceScore: number;
  reason: string;
  talkingPoints: string[];
  supportedQuestions: string[];
  emphasize: string;
  starOutline: string;
  technicalHighlights: string[];
  outcomeHighlights: string[];
}

export interface AppData {
  version: 1;
  companies: CompanyPrep[];
  questions: Question[];
  projectSnapshots: ProjectSnapshot[];
  recommendations: ProjectRecommendation[];
}

export const PERSISTED_FORMAT_VERSION = 2 as const;

export interface PersistedRoot {
  formatVersion: typeof PERSISTED_FORMAT_VERSION;
  savedAt: string | null;
  app: AppData;
  profile: ResumeProfile;
  settings: AppSettings;
}
