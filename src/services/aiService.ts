import type {
  AppSettings,
  CompanyPrep,
  ProjectRecommendation,
  ProjectSnapshot,
  Question,
  ResumeProfile,
} from "../types";
import { parseJsonFromModelText } from "../utils/jsonAi";
import { openaiChatCompletion } from "./openaiChat";
import {
  buildRecommendationsForCompany,
  buildRecommendationsWithOpenAi,
} from "./projectRelevanceService";
import {
  companyInsightsPrompt,
  companySpecificQuestionsPrompt,
  draftAnswersPrepPrompt,
  interviewPrepQuestionsPrompt,
  moreConfidentAnswerPrompt,
  polishRoughToInterviewPrompt,
  questionsToAskPrompt,
  rewriteRoughAnswerPrompt,
  roleInsightsPrompt,
  sectionOutlinePrompt,
  selectRelevantSnapshotsForPrompt,
  shortenAnswerPrompt,
  starAnswerPrompt,
} from "./promptTemplates";
import type { GeneratedQuestionDraft } from "../utils/parseGeneratedQuestions";
import type { GeneratedAnswerDraftRow } from "../utils/applyGeneratedAnswerRow";

export type { GeneratedAnswerDraftRow } from "../utils/applyGeneratedAnswerRow";

export type AiTask =
  | { kind: "rewrite_polished"; company: CompanyPrep; question: Question }
  | { kind: "star_answer"; company: CompanyPrep; question: Question; project?: ProjectSnapshot }
  | { kind: "shorten"; company: CompanyPrep; question: Question; text: string }
  | { kind: "more_confident"; company: CompanyPrep; question: Question; text: string }
  | { kind: "questions_to_ask"; company: CompanyPrep; count: number }
  | { kind: "section_outline"; company: CompanyPrep }
  | { kind: "company_specific_questions"; company: CompanyPrep; count: number };

export interface AiRunContext {
  settings: AppSettings;
  profile: ResumeProfile;
  snapshots: ProjectSnapshot[];
}

export type AiResult =
  | { ok: true; text: string; usedMock: boolean }
  | { ok: false; error: string; usedMock: boolean };

function mockOutput(task: AiTask): string {
  switch (task.kind) {
    case "rewrite_polished":
      return [
        "(Mock AI) Polished draft:",
        "",
        "I focus on outcomes users feel: fewer surprises, clearer recovery paths, and measurable improvements.",
        `This maps directly to ${task.company.companyName} because your product surface rewards careful engineering and communication.`,
        "",
        "Tip: add one metric or concrete artifact next pass.",
      ].join("\n");
    case "star_answer":
      return [
        "(Mock AI) STAR outline:",
        "",
        "Situation: scope was ambiguous and timeboxed.",
        "Task: deliver a trustworthy slice end-to-end.",
        "Action: clarified requirements, shipped iteratively, added guardrails.",
        "Result: faster reviews and fewer support escalations (estimate if needed).",
        task.project
          ? `\nAnchored to project: ${task.project.title}.`
          : "",
      ].join("\n");
    case "shorten":
      return `(Mock AI) Shorter version:\n${task.text.slice(0, Math.min(task.text.length, 420))}${task.text.length > 420 ? "…" : ""}`;
    case "more_confident":
      return `(Mock AI) More confident tone (same facts):\n${task.text}`;
    case "questions_to_ask":
      return [
        "(Mock AI) Questions you could ask:",
        "- How does the team balance speed vs reliability here?",
        "- What does success look like in the first 90 days?",
        "- What is the biggest product risk on the roadmap right now?",
      ]
        .slice(0, Math.max(3, task.count))
        .join("\n");
    case "section_outline":
      return [
        "(Mock AI) Likely prep outline:",
        "- Motivation and fit",
        "- Depth on 2 projects",
        "- Collaboration and conflict",
        "- System design or pragmatic tradeoffs",
        "- Your questions + next steps",
      ].join("\n");
    case "company_specific_questions":
      return JSON.stringify(
        Array.from({ length: Math.min(task.count, 5) }).map((_, i) => ({
          text: `(Mock) Company-specific question #${i + 1} for ${task.company.companyName}`,
          category: "company_specific",
          importance: "medium",
        })),
      );
    default:
      return "(Mock AI) No output.";
  }
}

async function sleep(ms: number) {
  await new Promise((r) => setTimeout(r, ms));
}

export function isOpenAiConfigured(settings: AppSettings): boolean {
  return Boolean(settings.openaiApiKey.trim());
}

export async function runAiTask(task: AiTask, ctx: AiRunContext): Promise<AiResult> {
  const apiKey = ctx.settings.openaiApiKey.trim();
  const model = ctx.settings.openaiModel.trim() || "gpt-4.1-mini";

  if (!apiKey) {
    await sleep(200);
    return { ok: true, text: mockOutput(task), usedMock: true };
  }

  try {
    let system = "";
    let user = "";
    let temperature = 0.35;

    switch (task.kind) {
      case "rewrite_polished": {
        const p = rewriteRoughAnswerPrompt({
          company: task.company,
          question: task.question,
          profile: ctx.profile,
          snapshots: ctx.snapshots,
        });
        system = p.system;
        user = p.user;
        break;
      }
      case "star_answer": {
        const p = starAnswerPrompt({
          company: task.company,
          question: task.question,
          profile: ctx.profile,
          snapshots: ctx.snapshots,
          project: task.project,
        });
        system = p.system;
        user = p.user;
        temperature = 0.3;
        break;
      }
      case "shorten": {
        const p = shortenAnswerPrompt({
          company: task.company,
          question: task.question,
          profile: ctx.profile,
          text: task.text,
        });
        system = p.system;
        user = p.user;
        temperature = 0.2;
        break;
      }
      case "more_confident": {
        const p = moreConfidentAnswerPrompt({
          company: task.company,
          question: task.question,
          profile: ctx.profile,
          text: task.text,
        });
        system = p.system;
        user = p.user;
        temperature = 0.35;
        break;
      }
      case "questions_to_ask": {
        const p = questionsToAskPrompt({
          company: task.company,
          profile: ctx.profile,
          count: task.count,
        });
        system = p.system;
        user = p.user;
        temperature = 0.35;
        break;
      }
      case "section_outline": {
        const p = sectionOutlinePrompt({ company: task.company, profile: ctx.profile });
        system = p.system;
        user = p.user;
        temperature = 0.35;
        break;
      }
      case "company_specific_questions": {
        const p = companySpecificQuestionsPrompt({
          company: task.company,
          profile: ctx.profile,
          count: task.count,
        });
        system = p.system;
        user = p.user;
        temperature = 0.35;
        break;
      }
      default:
        return { ok: false, error: "Unknown AI task.", usedMock: false };
    }

    const res = await openaiChatCompletion({ apiKey, model, system, user, temperature });
    if (!res.ok) {
      return { ok: false, error: res.error, usedMock: false };
    }
    return { ok: true, text: res.text, usedMock: false };
  } catch (e) {
    const message = e instanceof Error ? e.message : "Unexpected error";
    return { ok: false, error: message, usedMock: false };
  }
}

// --- Context-driven prep generators (JSON → app fields) ---

export type PrepGenResult<T> =
  | { ok: true; data: T; usedMock: boolean }
  | { ok: false; error: string; usedMock: boolean };

export interface CompanyInsightsData {
  whatTheCompanyDoes: string[];
  industry: string;
  productsAndServices: string[];
  keyFocusAreas: string[];
  cultureSignals: string[];
  whatMattersForThisRole: string[];
  whyThisCompanyMightHireYou: string[];
}

export interface RoleInsightsData {
  keyExpectations: string[];
  skillsTheyCareAbout: string[];
  whatSuccessLooksLike: string[];
  scopeSignals: string[];
}

function lines(v: unknown): string[] {
  if (!Array.isArray(v)) return [];
  return v
    .filter((x): x is string => typeof x === "string" && x.trim().length > 0)
    .map((x) => x.trim());
}

function oneLine(v: unknown, fallback: string): string {
  return typeof v === "string" && v.trim() ? v.trim() : fallback;
}

export function formatCompanyInsightsToNotes(d: CompanyInsightsData): string {
  const block = (title: string, items: string[]) =>
    items.length ? [`## ${title}`, ...items.map((x) => `- ${x}`), ""].join("\n") : "";
  return [
    block("What the company does", d.whatTheCompanyDoes),
    d.industry ? `## Industry\n- ${d.industry}\n` : "",
    block("Products / services", d.productsAndServices),
    block("Key focus areas", d.keyFocusAreas),
    block("Culture signals", d.cultureSignals),
    block("What matters for this role", d.whatMattersForThisRole),
    block("Why they might hire you (grounded in your background)", d.whyThisCompanyMightHireYou),
  ]
    .join("\n")
    .trim();
}

export function formatRoleInsightsToNotes(d: RoleInsightsData): string {
  const block = (title: string, items: string[]) =>
    items.length ? [`## ${title}`, ...items.map((x) => `- ${x}`), ""].join("\n") : "";
  return [
    block("Key expectations", d.keyExpectations),
    block("Skills they care about", d.skillsTheyCareAbout),
    block("What success looks like", d.whatSuccessLooksLike),
    block("Scope / seniority signals", d.scopeSignals),
  ]
    .join("\n")
    .trim();
}

function parseCompanyInsights(text: string): CompanyInsightsData {
  const raw = parseJsonFromModelText(text) as Record<string, unknown>;
  const productsRaw = raw.productsAndServices ?? raw.productsServices;
  const productsAndServices = Array.isArray(productsRaw)
    ? lines(productsRaw)
    : typeof productsRaw === "string" && productsRaw.trim()
      ? [productsRaw.trim()]
      : [];
  return {
    whatTheCompanyDoes: lines(raw.whatTheCompanyDoes),
    industry: oneLine(raw.industry, ""),
    productsAndServices,
    keyFocusAreas: lines(raw.keyFocusAreas),
    cultureSignals: lines(raw.cultureSignals),
    whatMattersForThisRole: lines(raw.whatMattersForThisRole),
    whyThisCompanyMightHireYou: lines(raw.whyThisCompanyMightHireYou),
  };
}

function parseRoleInsights(text: string): RoleInsightsData {
  const raw = parseJsonFromModelText(text) as Record<string, unknown>;
  return {
    keyExpectations: lines(raw.keyExpectations),
    skillsTheyCareAbout: lines(raw.skillsTheyCareAbout),
    whatSuccessLooksLike: lines(raw.whatSuccessLooksLike),
    scopeSignals: lines(raw.scopeSignals),
  };
}

function mockCompanyInsights(company: CompanyPrep, profile: ResumeProfile): CompanyInsightsData {
  const projHint =
    profile.shortBio || profile.experienceSummary || "(add profile details in Settings)";
  return {
    whatTheCompanyDoes: [
      `(Mock) ${company.companyName} is commonly known for its core product area—verify details on the official site.`,
      "Use public sources before the interview to name one concrete product surface.",
    ],
    industry: "(Mock) Infer from company research",
    productsAndServices: ["(Mock) Primary customer-facing offerings (confirm)", "Internal platforms teams depend on (confirm)"],
    keyFocusAreas: ["(Mock) Reliability and customer trust", "(Mock) Iteration speed where safe"],
    cultureSignals: ["(Mock) Check careers page and engineering blog tone"],
    whatMattersForThisRole: [
      `(Mock) Align stories to: ${company.roleTitle}`,
      "(Mock) Prepare 2 metrics or outcomes you truly own",
    ],
    whyThisCompanyMightHireYou: [
      `(Mock) Grounded hint only: ${projHint.slice(0, 120)}${projHint.length > 120 ? "…" : ""}`,
      "(Mock) Add proof: one shipped artifact and one collaboration story from your background",
    ],
  };
}

function mockRoleInsights(company: CompanyPrep): RoleInsightsData {
  return {
    keyExpectations: [
      `(Mock) Own outcomes for ${company.roleTitle}`,
      "(Mock) Communicate tradeoffs clearly under ambiguity",
    ],
    skillsTheyCareAbout: [
      "(Mock) Core stack + debugging discipline",
      "(Mock) Product sense and stakeholder alignment",
    ],
    whatSuccessLooksLike: [
      "(Mock) Reliable delivery in first 90 days",
      "(Mock) Measurable improvement to a team workflow",
    ],
    scopeSignals: ["(Mock) Confirm team size and on-call expectations in the interview"],
  };
}

const PREP_Q_CATS: GeneratedQuestionDraft["category"][] = [
  "why_company",
  "why_role",
  "behavioral",
  "technical",
  "project_based",
  "company_specific",
  "about_me",
];

function mockInterviewPrepQuestions(company: CompanyPrep, count: number): GeneratedQuestionDraft[] {
  const n = Math.min(Math.max(count, 4), 12);
  return Array.from({ length: n }).map((_, i) => ({
    text: `(Mock) Question ${i + 1}: Why ${company.companyName} for the ${company.roleTitle} role?`,
    category: PREP_Q_CATS[i % PREP_Q_CATS.length]!,
    importance: i % 3 === 0 ? "high" : "medium",
  }));
}

function mockDraftAnswers(questions: Pick<Question, "id" | "text">[]): GeneratedAnswerDraftRow[] {
  return questions.map((q) => {
    const roughDraft = [
      "(Mock rough)",
      `Question: ${q.text}`,
      "Use 2–3 real bullets from your profile/projects; avoid invented metrics.",
      "Close with what you want to learn about the team.",
    ].join("\n");
    const polishedAnswer = [
      `(Mock polished) For “${q.text.slice(0, 80)}${q.text.length > 80 ? "…" : ""}” I’d answer in my own words:`,
      "I stick to what I’ve shipped, name one tradeoff I owned, and connect it to how I’d ramp here—without inventing metrics or titles I didn’t have.",
    ].join(" ");
    return {
      questionId: q.id,
      roughDraft,
      polishedAnswer,
      speakingTips: ["Aim for ~90 seconds", "Pause after your thesis", "End with one real question back"],
    };
  });
}

function parseInterviewPrepQuestionsJson(text: string): GeneratedQuestionDraft[] {
  const parsed = parseJsonFromModelText(text) as unknown;
  if (!Array.isArray(parsed)) {
    throw new Error("Expected a JSON array of questions.");
  }
  const out: GeneratedQuestionDraft[] = [];
  const cats = new Set<string>([
    "about_me",
    "why_company",
    "why_role",
    "behavioral",
    "technical",
    "project_based",
    "company_specific",
  ]);
  const imp = new Set<string>(["low", "medium", "high"]);
  for (const row of parsed) {
    if (!row || typeof row !== "object") continue;
    const r = row as Record<string, unknown>;
    const qText = typeof r.text === "string" ? r.text.trim() : "";
    if (!qText) continue;
    const cat = typeof r.category === "string" ? r.category : "behavioral";
    const category = (cats.has(cat) ? cat : "behavioral") as GeneratedQuestionDraft["category"];
    const impRaw = typeof r.importance === "string" ? r.importance : "medium";
    const importance = (imp.has(impRaw) ? impRaw : "medium") as GeneratedQuestionDraft["importance"];
    out.push({ text: qText, category, importance });
  }
  if (out.length === 0) throw new Error("No valid questions in AI output.");
  return out;
}

function parseStringArrayField(v: unknown): string[] {
  if (!Array.isArray(v)) return [];
  return v
    .filter((x): x is string => typeof x === "string" && x.trim().length > 0)
    .map((x) => x.trim());
}

function parseDraftAnswersJson(text: string, expectedIds: Set<string>): GeneratedAnswerDraftRow[] {
  const parsed = parseJsonFromModelText(text) as Record<string, unknown>;
  const drafts = parsed.drafts;
  if (!Array.isArray(drafts)) throw new Error('Expected JSON object with "drafts" array.');
  const out: GeneratedAnswerDraftRow[] = [];
  for (const row of drafts) {
    if (!row || typeof row !== "object") continue;
    const r = row as Record<string, unknown>;
    const questionId = typeof r.questionId === "string" ? r.questionId : "";
    if (!questionId || !expectedIds.has(questionId)) continue;
    const linesRaw = r.roughDraftLines;
    let roughDraft = "";
    if (Array.isArray(linesRaw)) {
      roughDraft = linesRaw
        .filter((x): x is string => typeof x === "string" && x.trim().length > 0)
        .map((x) => x.trim())
        .join("\n");
    } else if (typeof r.roughDraft === "string") {
      roughDraft = r.roughDraft.trim();
    }
    if (!roughDraft) continue;

    let polishedAnswer = "";
    if (typeof r.polishedAnswer === "string") {
      polishedAnswer = r.polishedAnswer.trim();
    } else if (Array.isArray(r.polishedAnswerLines)) {
      polishedAnswer = (r.polishedAnswerLines as unknown[])
        .filter((x): x is string => typeof x === "string" && x.trim().length > 0)
        .map((x) => x.trim())
        .join("\n");
    }

    const speakingTips = parseStringArrayField(r.speakingTips);

    out.push({ questionId, roughDraft, polishedAnswer, speakingTips });
  }
  if (out.length === 0) throw new Error("No valid answer drafts in AI output.");
  return out;
}

function parsePolishRoughJson(text: string): { polishedAnswer: string; speakingTips: string[] } {
  const raw = parseJsonFromModelText(text) as Record<string, unknown>;
  let polishedAnswer = "";
  if (typeof raw.polishedAnswer === "string") polishedAnswer = raw.polishedAnswer.trim();
  else if (Array.isArray(raw.polishedAnswerLines)) {
    polishedAnswer = (raw.polishedAnswerLines as unknown[])
      .filter((x): x is string => typeof x === "string" && x.trim().length > 0)
      .map((x) => x.trim())
      .join("\n");
  }
  const speakingTips = parseStringArrayField(raw.speakingTips);
  if (!polishedAnswer) throw new Error("No polishedAnswer in AI output.");
  return { polishedAnswer, speakingTips };
}

export async function generateCompanyInsights(
  ctx: AiRunContext,
  company: CompanyPrep,
  projects: ProjectSnapshot[],
): Promise<PrepGenResult<{ notes: string; structured: CompanyInsightsData }>> {
  const apiKey = ctx.settings.openaiApiKey.trim();
  const model = ctx.settings.openaiModel.trim() || "gpt-4.1-mini";
  if (!apiKey) {
    await sleep(200);
    const structured = mockCompanyInsights(company, ctx.profile);
    return {
      ok: true,
      data: { structured, notes: formatCompanyInsightsToNotes(structured) },
      usedMock: true,
    };
  }
  try {
    const { system, user } = companyInsightsPrompt({
      company,
      profile: ctx.profile,
      projects,
    });
    const res = await openaiChatCompletion({ apiKey, model, system, user, temperature: 0.25 });
    if (!res.ok) return { ok: false, error: res.error, usedMock: false };
    const structured = parseCompanyInsights(res.text);
    return {
      ok: true,
      data: { structured, notes: formatCompanyInsightsToNotes(structured) },
      usedMock: false,
    };
  } catch (e) {
    const message = e instanceof Error ? e.message : "Could not parse company insights.";
    return { ok: false, error: message, usedMock: false };
  }
}

export async function generateRoleInsights(
  ctx: AiRunContext,
  company: CompanyPrep,
  projects: ProjectSnapshot[],
): Promise<PrepGenResult<{ notes: string; structured: RoleInsightsData }>> {
  const apiKey = ctx.settings.openaiApiKey.trim();
  const model = ctx.settings.openaiModel.trim() || "gpt-4.1-mini";
  if (!apiKey) {
    await sleep(200);
    const structured = mockRoleInsights(company);
    return {
      ok: true,
      data: { structured, notes: formatRoleInsightsToNotes(structured) },
      usedMock: true,
    };
  }
  try {
    const { system, user } = roleInsightsPrompt({ company, profile: ctx.profile, projects });
    const res = await openaiChatCompletion({ apiKey, model, system, user, temperature: 0.25 });
    if (!res.ok) return { ok: false, error: res.error, usedMock: false };
    const structured = parseRoleInsights(res.text);
    return {
      ok: true,
      data: { structured, notes: formatRoleInsightsToNotes(structured) },
      usedMock: false,
    };
  } catch (e) {
    const message = e instanceof Error ? e.message : "Could not parse role insights.";
    return { ok: false, error: message, usedMock: false };
  }
}

export async function generateProjectRecommendations(
  ctx: AiRunContext,
  company: CompanyPrep,
): Promise<PrepGenResult<ProjectRecommendation[]>> {
  if (!ctx.settings.openaiApiKey.trim()) {
    await sleep(200);
    return {
      ok: true,
      data: buildRecommendationsForCompany(company, ctx.snapshots, ctx.profile),
      usedMock: true,
    };
  }
  try {
    const data = await buildRecommendationsWithOpenAi({
      company,
      snapshots: ctx.snapshots,
      profile: ctx.profile,
      settings: ctx.settings,
    });
    return { ok: true, data, usedMock: false };
  } catch {
    return {
      ok: true,
      data: buildRecommendationsForCompany(company, ctx.snapshots, ctx.profile),
      usedMock: true,
    };
  }
}

export async function generateInterviewQuestions(
  ctx: AiRunContext,
  company: CompanyPrep,
  projects: ProjectSnapshot[],
  count: number,
): Promise<PrepGenResult<GeneratedQuestionDraft[]>> {
  const apiKey = ctx.settings.openaiApiKey.trim();
  const model = ctx.settings.openaiModel.trim() || "gpt-4.1-mini";
  if (!apiKey) {
    await sleep(200);
    return { ok: true, data: mockInterviewPrepQuestions(company, count), usedMock: true };
  }
  try {
    const { system, user } = interviewPrepQuestionsPrompt({
      company,
      profile: ctx.profile,
      projects,
      count,
    });
    const res = await openaiChatCompletion({ apiKey, model, system, user, temperature: 0.35 });
    if (!res.ok) return { ok: false, error: res.error, usedMock: false };
    const data = parseInterviewPrepQuestionsJson(res.text);
    return { ok: true, data, usedMock: false };
  } catch (e) {
    const message = e instanceof Error ? e.message : "Could not parse interview questions.";
    return { ok: false, error: message, usedMock: false };
  }
}

export async function generateDraftAnswers(
  ctx: AiRunContext,
  company: CompanyPrep,
  projects: ProjectSnapshot[],
  questions: Question[],
): Promise<PrepGenResult<GeneratedAnswerDraftRow[]>> {
  const subset = questions.filter((q) => q.companyPrepId === company.id);
  if (subset.length === 0) {
    return { ok: false, error: "No questions to draft answers for.", usedMock: false };
  }
  const apiKey = ctx.settings.openaiApiKey.trim();
  const model = ctx.settings.openaiModel.trim() || "gpt-4.1-mini";
  const idSet = new Set(subset.map((q) => q.id));
  if (!apiKey) {
    await sleep(200);
    return { ok: true, data: mockDraftAnswers(subset), usedMock: true };
  }
  try {
    const { system, user } = draftAnswersPrepPrompt({
      company,
      profile: ctx.profile,
      projects,
      questions: subset.map((q) => ({ id: q.id, text: q.text, category: q.category })),
    });
    const res = await openaiChatCompletion({ apiKey, model, system, user, temperature: 0.35 });
    if (!res.ok) return { ok: false, error: res.error, usedMock: false };
    const data = parseDraftAnswersJson(res.text, idSet);
    return { ok: true, data, usedMock: false };
  } catch (e) {
    const message = e instanceof Error ? e.message : "Could not parse draft answers.";
    return { ok: false, error: message, usedMock: false };
  }
}

export async function polishInterviewAnswerFromRough(
  ctx: AiRunContext,
  company: CompanyPrep,
  question: Question,
): Promise<PrepGenResult<{ polishedAnswer: string; speakingTips: string[] }>> {
  if (!question.roughAnswer.trim()) {
    return { ok: false, error: "Add a rough answer first.", usedMock: false };
  }
  const apiKey = ctx.settings.openaiApiKey.trim();
  const model = ctx.settings.openaiModel.trim() || "gpt-4.1-mini";
  const projects = selectRelevantSnapshotsForPrompt({
    snapshots: ctx.snapshots,
    linkedId: question.linkedProjectId,
    maxExtra: 3,
  });
  if (!apiKey) {
    await sleep(200);
    const polishedAnswer = [
      "(Mock polished) I’d keep the same facts as my rough notes, tighten the arc, and speak in first person.",
      question.roughAnswer.slice(0, 520) + (question.roughAnswer.length > 520 ? "…" : ""),
    ].join("\n\n");
    return {
      ok: true,
      data: {
        polishedAnswer,
        speakingTips: ["Aim for under 90 seconds", "Pause after your thesis", "End with one real question"],
      },
      usedMock: true,
    };
  }
  try {
    const { system, user } = polishRoughToInterviewPrompt({
      company,
      question,
      profile: ctx.profile,
      projects,
    });
    const res = await openaiChatCompletion({ apiKey, model, system, user, temperature: 0.32 });
    if (!res.ok) return { ok: false, error: res.error, usedMock: false };
    const data = parsePolishRoughJson(res.text);
    return { ok: true, data, usedMock: false };
  } catch (e) {
    const message = e instanceof Error ? e.message : "Could not parse polished answer.";
    return { ok: false, error: message, usedMock: false };
  }
}
