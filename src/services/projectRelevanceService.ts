import type {
  AppSettings,
  CompanyPrep,
  ProjectRecommendation,
  ProjectSnapshot,
  ResumeProfile,
} from "../types";
import { newId } from "../utils/id";
import { parseJsonFromModelText } from "../utils/jsonAi";
import { openaiChatCompletion } from "./openaiChat";
import { projectRankingPrompt } from "./promptTemplates";

const STOP = new Set([
  "the",
  "and",
  "for",
  "with",
  "you",
  "your",
  "are",
  "was",
  "that",
  "this",
  "from",
  "into",
  "our",
  "work",
  "team",
  "role",
  "job",
  "will",
  "have",
  "has",
  "not",
  "but",
  "can",
  "all",
  "any",
  "per",
  "end",
]);

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z0-9+#]+/g)
    .filter((t) => t.length > 2 && !STOP.has(t));
}

function unique(list: string[]): string[] {
  return Array.from(new Set(list));
}

function scoreProject(companyText: string, project: ProjectSnapshot): number {
  const cTokens = new Set(tokenize(companyText));
  if (cTokens.size === 0) return 50;

  const buckets = [
    project.title,
    project.shortDescription,
    project.tags.join(" "),
    project.techStack.join(" "),
    project.features.join(" "),
    project.goals.join(" "),
    project.challenges.join(" "),
    project.outcomes.join(" "),
    project.lessons.join(" "),
  ];

  let hits = 0;
  let checks = 0;
  for (const chunk of buckets) {
    for (const t of unique(tokenize(chunk))) {
      checks += 1;
      if (cTokens.has(t)) hits += 1;
    }
  }

  const density = checks === 0 ? 0 : hits / checks;
  const base = 55 + Math.round(density * 140);
  const tagBoost = project.tags.some((tag) =>
    tokenize(companyText).includes(tag.toLowerCase()),
  )
    ? 6
    : 0;
  return Math.min(98, Math.max(52, base + tagBoost));
}

function companyContextText(company: CompanyPrep, profile: ResumeProfile): string {
  return [
    company.roleTitle,
    company.jobDescription,
    company.companyNotes,
    company.companyName,
    profile.resumeText,
    profile.experienceSummary,
    profile.shortBio,
    profile.strengths.join(" "),
    profile.targetRoles.join(" "),
    profile.interests.join(" "),
  ].join(" ");
}

export function buildRecommendationsForCompany(
  company: CompanyPrep,
  snapshots: ProjectSnapshot[],
  profile: ResumeProfile,
): ProjectRecommendation[] {
  const companyText = companyContextText(company, profile);

  const ranked = snapshots
    .map((project) => ({
      project,
      relevanceScore: scoreProject(companyText, project),
    }))
    .sort((a, b) => b.relevanceScore - a.relevanceScore);

  return ranked.map(({ project, relevanceScore }) => {
    const topFeatures = project.features.slice(0, 3);
    const topChallenges = project.challenges.slice(0, 2);
    return {
      id: newId("rec"),
      companyPrepId: company.id,
      projectId: project.id,
      relevanceScore,
      reason: `Heuristic match using role text + your background fields against ${project.title} (${project.tags.slice(0, 3).join(", ") || "general fit"}).`,
      talkingPoints: unique([
        ...topFeatures.map((f) => `Feature angle: ${f}`),
        `Tech: ${project.techStack.slice(0, 3).join(", ")}`,
      ]).slice(0, 5),
      supportedQuestions: [
        "Tell me about a challenging project",
        "Describe a technical decision you defended",
        "What did you learn shipping this?",
      ],
      emphasize:
        topChallenges[0] ??
        project.shortDescription.slice(0, 120) +
          (project.shortDescription.length > 120 ? "…" : ""),
      starOutline: `Situation: ${project.title} context. Task: deliver value with constraints. Action: ${topFeatures[0] ?? "iterate on core workflow"}. Result: ${project.outcomes[0] ?? "measurable improvement"}.`,
      technicalHighlights: project.challenges.slice(0, 3),
      outcomeHighlights: project.outcomes.slice(0, 3),
    };
  });
}

function normalizeAiRow(row: unknown, companyId: string): ProjectRecommendation | null {
  if (!row || typeof row !== "object") return null;
  const r = row as Record<string, unknown>;
  const projectId = typeof r.projectId === "string" ? r.projectId : "";
  if (!projectId) return null;
  const relevanceScore =
    typeof r.relevanceScore === "number"
      ? r.relevanceScore
      : Number(r.relevanceScore) || 0;
  return {
    id: newId("rec"),
    companyPrepId: companyId,
    projectId,
    relevanceScore: Math.max(0, Math.min(100, Math.round(relevanceScore))),
    reason: typeof r.reason === "string" ? r.reason : "",
    talkingPoints: Array.isArray(r.talkingPoints)
      ? r.talkingPoints.filter((x): x is string => typeof x === "string")
      : [],
    supportedQuestions: Array.isArray(r.supportedQuestions)
      ? r.supportedQuestions.filter((x): x is string => typeof x === "string")
      : [],
    emphasize: typeof r.emphasize === "string" ? r.emphasize : "",
    starOutline: typeof r.starOutline === "string" ? r.starOutline : "",
    technicalHighlights: Array.isArray(r.technicalHighlights)
      ? r.technicalHighlights.filter((x): x is string => typeof x === "string")
      : [],
    outcomeHighlights: Array.isArray(r.outcomeHighlights)
      ? r.outcomeHighlights.filter((x): x is string => typeof x === "string")
      : [],
  };
}

export async function buildRecommendationsWithOpenAi(input: {
  company: CompanyPrep;
  snapshots: ProjectSnapshot[];
  profile: ResumeProfile;
  settings: AppSettings;
}): Promise<ProjectRecommendation[]> {
  const key = input.settings.openaiApiKey.trim();
  if (!key) {
    return buildRecommendationsForCompany(input.company, input.snapshots, input.profile);
  }
  const { system, user } = projectRankingPrompt({
    company: input.company,
    projects: input.snapshots,
    profile: input.profile,
  });
  const res = await openaiChatCompletion({
    apiKey: key,
    model: input.settings.openaiModel,
    system,
    user,
    temperature: 0.25,
  });
  if (!res.ok) {
    throw new Error(res.error);
  }
  const parsed = parseJsonFromModelText(res.text);
  if (!Array.isArray(parsed)) {
    throw new Error("AI recommendations were not a JSON array.");
  }
  const rows = parsed
    .map((row) => normalizeAiRow(row, input.company.id))
    .filter((x): x is ProjectRecommendation => Boolean(x));
  const valid = rows.filter((r) => input.snapshots.some((p) => p.id === r.projectId));
  if (valid.length === 0) {
    throw new Error("AI returned no usable project recommendations.");
  }
  return valid.sort((a, b) => b.relevanceScore - a.relevanceScore);
}
