import type { CompanyPrep, ProjectSnapshot, Question, ResumeProfile } from "../types";

export function formatProfileForPrompt(profile: ResumeProfile): string {
  const strengths = profile.strengths.length
    ? profile.strengths.map((s) => `- ${s}`).join("\n")
    : "(none listed)";
  const roles = profile.targetRoles.length ? profile.targetRoles.join(", ") : "(none listed)";
  const interests = profile.interests.length ? profile.interests.join(", ") : "(none listed)";
  return [
    "Candidate background (truthful; do not invent beyond this):",
    `Short bio: ${profile.shortBio || "(empty)"}`,
    `Experience summary: ${profile.experienceSummary || "(empty)"}`,
    `Strengths:\n${strengths}`,
    `Target roles: ${roles}`,
    `Interests: ${interests}`,
    "",
    "Resume / background text:",
    profile.resumeText || "(empty)",
  ].join("\n");
}

export function formatCompanyForPrompt(company: CompanyPrep): string {
  return [
    `Company: ${company.companyName}`,
    `Role: ${company.roleTitle}`,
    `Company notes:\n${company.companyNotes || "(empty)"}`,
    `Job description:\n${company.jobDescription || "(empty)"}`,
  ].join("\n");
}

export function formatProjectSnapshotDetailed(project: ProjectSnapshot): string {
  return [
    `Project id: ${project.id}`,
    `Title: ${project.title}`,
    `Summary: ${project.shortDescription}`,
    `Goals: ${project.goals.join(" | ") || "(none)"}`,
    `Features: ${project.features.join(" | ") || "(none)"}`,
    `Tech stack: ${project.techStack.join(", ") || "(none)"}`,
    `Challenges: ${project.challenges.join(" | ") || "(none)"}`,
    `Outcomes: ${project.outcomes.join(" | ") || "(none)"}`,
    `Lessons: ${project.lessons.join(" | ") || "(none)"}`,
    `Tags: ${project.tags.join(", ") || "(none)"}`,
  ].join("\n");
}

export function selectRelevantSnapshotsForPrompt(input: {
  snapshots: ProjectSnapshot[];
  linkedId: string | null;
  maxExtra?: number;
}): ProjectSnapshot[] {
  const maxExtra = input.maxExtra ?? 3;
  const byId = new Map(input.snapshots.map((p) => [p.id, p]));
  const out: ProjectSnapshot[] = [];
  if (input.linkedId) {
    const p = byId.get(input.linkedId);
    if (p) out.push(p);
  }
  for (const p of input.snapshots) {
    if (out.length >= 1 + maxExtra) break;
    if (out.some((x) => x.id === p.id)) continue;
    out.push(p);
  }
  return out;
}

const COACH_RULES = [
  "You are an interview coach for a real candidate.",
  "Write answers that are clear, concise, confident, and natural—not robotic.",
  "Stay truthful to the provided background and projects. Do not invent employers, dates, metrics, or responsibilities.",
  "If information is missing, keep claims general or ask the candidate to fill in specifics later.",
].join("\n");

/** Shared rules for JSON prep generators (company/role/questions/drafts). */
export const CONTEXT_DRIVEN_JSON_RULES = [
  COACH_RULES,
  "INPUT includes: company name, role title, job description, company notes, full user profile, and project summaries.",
  "Do not invent fake experience for the candidate. Use only provided background and project summaries for candidate-specific claims.",
  "You may use general public knowledge about the company name for company/role context, but do not fabricate confidential or speculative facts.",
  "Make draft answers realistic, human, and interview-ready; prioritize clarity and confidence.",
  "Return structured JSON only: no markdown fences, no prose outside the JSON object.",
  "Prefer arrays of short lines over long paragraphs inside strings.",
].join("\n");

export function formatProjectsBlockForPrep(projects: ProjectSnapshot[]): string {
  if (projects.length === 0) return "(no project snapshots provided)";
  return projects.map((p) => formatProjectSnapshotDetailed(p)).join("\n\n---\n\n");
}

export function formatFullPrepInputBlock(input: {
  company: CompanyPrep;
  profile: ResumeProfile;
  projects: ProjectSnapshot[];
}): string {
  return [
    "INPUT:",
    "",
    formatCompanyForPrompt(input.company),
    "",
    "USER PROFILE:",
    formatProfileForPrompt(input.profile),
    "",
    "PROJECT SNAPSHOTS:",
    formatProjectsBlockForPrep(input.projects),
  ].join("\n");
}

export function companyInsightsPrompt(input: {
  company: CompanyPrep;
  profile: ResumeProfile;
  projects: ProjectSnapshot[];
}): { system: string; user: string } {
  const user = [
    formatFullPrepInputBlock(input),
    "",
    "TASK: Produce a company snapshot for interview prep.",
    "",
    `Return JSON only with this exact shape (all arrays are arrays of short strings; keep each string one line):
{
  "whatTheCompanyDoes": string[],
  "industry": string,
  "productsAndServices": string[],
  "keyFocusAreas": string[],
  "cultureSignals": string[],
  "whatMattersForThisRole": string[],
  "whyThisCompanyMightHireYou": string[]
}
Rules for "whyThisCompanyMightHireYou": only use strengths/experience/projects present in the profile or project summaries; if sparse, return 1-2 cautious, general fit lines that invite the candidate to add proof.`,
  ].join("\n");
  return { system: CONTEXT_DRIVEN_JSON_RULES, user };
}

export function roleInsightsPrompt(input: {
  company: CompanyPrep;
  profile: ResumeProfile;
  projects: ProjectSnapshot[];
}): { system: string; user: string } {
  const user = [
    formatFullPrepInputBlock(input),
    "",
    "TASK: Summarize what this role likely expects based on the role title, job description, and company context.",
    "",
    `Return JSON only:
{
  "keyExpectations": string[],
  "skillsTheyCareAbout": string[],
  "whatSuccessLooksLike": string[],
  "scopeSignals": string[]
}
Use short lines. If the job description is empty, infer cautiously from role title and company context and note uncertainty implicitly via careful wording (still short lines).`,
  ].join("\n");
  return { system: CONTEXT_DRIVEN_JSON_RULES, user };
}

export function interviewPrepQuestionsPrompt(input: {
  company: CompanyPrep;
  profile: ResumeProfile;
  projects: ProjectSnapshot[];
  count: number;
}): { system: string; user: string } {
  const user = [
    formatFullPrepInputBlock(input),
    "",
    `TASK: Generate ${input.count} interview questions the candidate may face.`,
    "",
    `Return JSON only: an array of objects with keys:
- "text" (string)
- "category" (one of: why_company, why_role, behavioral, technical, project_based, company_specific, about_me)
- "importance" (one of: low, medium, high)
Include a balanced mix across categories. Do not include questions_to_ask or weak_spots.`,
  ].join("\n");
  return { system: CONTEXT_DRIVEN_JSON_RULES, user };
}

export function draftAnswersPrepPrompt(input: {
  company: CompanyPrep;
  profile: ResumeProfile;
  projects: ProjectSnapshot[];
  questions: { id: string; text: string; category: string }[];
}): { system: string; user: string } {
  const qBlock = JSON.stringify(input.questions, null, 2);
  const user = [
    formatFullPrepInputBlock(input),
    "",
    "QUESTIONS (generate a rough spoken draft for each by id):",
    qBlock,
    "",
    `Return JSON only:
{
  "drafts": [
    {
      "questionId": string,
      "roughDraftLines": string[],
      "polishedAnswer": string,
      "speakingTips": string[]
    }
  ]
}
Rules: one entry per question id.
- roughDraftLines: 3-8 short lines, conversational bullet-style facts only from profile/projects; no invented employers/metrics.
- polishedAnswer: one cohesive spoken response (about 90-160 words), first person, confident and natural—what you would say aloud in ~60-90 seconds. Must not add new factual claims beyond rough + profile/projects.
- speakingTips: 2-5 very short reminders (delivery, pacing, emphasis)—optional but prefer non-empty.`,
  ].join("\n");
  return { system: CONTEXT_DRIVEN_JSON_RULES, user };
}

export function polishRoughToInterviewPrompt(input: {
  company: CompanyPrep;
  question: Question;
  profile: ResumeProfile;
  projects: ProjectSnapshot[];
}): { system: string; user: string } {
  const snapsBlock = input.projects.map((p) => formatProjectSnapshotDetailed(p)).join("\n\n---\n\n");
  const user = [
    formatCompanyForPrompt(input.company),
    "",
    formatProfileForPrompt(input.profile),
    "",
    `Interview question:\n${input.question.text}`,
    "",
    "Rough answer (only source of facts; polish without inventing new employers, dates, or metrics):",
    input.question.roughAnswer.trim() || "(empty)",
    "",
    "PROJECT SNAPSHOTS:",
    snapsBlock || "(none)",
    "",
    `Return JSON only:
{
  "polishedAnswer": string,
  "speakingTips": string[]
}
polishedAnswer: one cohesive spoken response (about 90-160 words), first person, interview-ready. speakingTips: 2-5 short delivery reminders.`,
  ].join("\n");
  return { system: CONTEXT_DRIVEN_JSON_RULES, user };
}

export function rewriteRoughAnswerPrompt(input: {
  company: CompanyPrep;
  question: Question;
  profile: ResumeProfile;
  snapshots: ProjectSnapshot[];
}): { system: string; user: string } {
  const linked = input.question.linkedProjectId
    ? input.snapshots.find((p) => p.id === input.question.linkedProjectId)
    : undefined;
  const contextSnaps = selectRelevantSnapshotsForPrompt({
    snapshots: input.snapshots,
    linkedId: input.question.linkedProjectId,
    maxExtra: 3,
  });
  const snapsBlock = contextSnaps
    .map((p) => formatProjectSnapshotDetailed(p))
    .join("\n\n---\n\n");

  const user = [
    formatCompanyForPrompt(input.company),
    "",
    formatProfileForPrompt(input.profile),
    "",
    `Interview question:\n${input.question.text}`,
    "",
    `Candidate rough notes / draft:\n${input.question.roughAnswer || "(empty)"}`,
    "",
    linked
      ? `Primary project to anchor (if helpful): ${linked.title}`
      : "No linked project selected.",
    "",
    "Relevant project snapshots:",
    snapsBlock || "(none imported)",
    "",
    "Task: Rewrite into a polished interview answer (spoken tone).",
  ].join("\n");

  return { system: COACH_RULES, user };
}

export function starAnswerPrompt(input: {
  company: CompanyPrep;
  question: Question;
  profile: ResumeProfile;
  snapshots: ProjectSnapshot[];
  project?: ProjectSnapshot;
}): { system: string; user: string } {
  const primary = input.project;
  const snaps = primary
    ? [primary, ...input.snapshots.filter((p) => p.id !== primary.id).slice(0, 2)]
    : selectRelevantSnapshotsForPrompt({
        snapshots: input.snapshots,
        linkedId: input.question.linkedProjectId,
        maxExtra: 2,
      });
  const snapsBlock = snaps.map((p) => formatProjectSnapshotDetailed(p)).join("\n\n---\n\n");

  const user = [
    formatCompanyForPrompt(input.company),
    "",
    formatProfileForPrompt(input.profile),
    "",
    `Interview question:\n${input.question.text}`,
    "",
    `Rough notes:\n${input.question.roughAnswer || "(empty)"}`,
    "",
    "Project evidence:",
    snapsBlock || "(none imported)",
    "",
    "Task: Produce a STAR answer (Situation, Task, Action, Result) using only supported facts.",
  ].join("\n");

  return {
    system: `${COACH_RULES}\nFormat with clear STAR headings.`,
    user,
  };
}

export function shortenAnswerPrompt(input: {
  company: CompanyPrep;
  question: Question;
  profile: ResumeProfile;
  text: string;
}): { system: string; user: string } {
  const user = [
    formatCompanyForPrompt(input.company),
    "",
    formatProfileForPrompt(input.profile),
    "",
    `Question:\n${input.question.text}`,
    "",
    "Answer to shorten (keep facts; remove filler):",
    input.text || "(empty)",
  ].join("\n");
  return {
    system: `${COACH_RULES}\nReturn only the shortened answer text.`,
    user,
  };
}

export function moreConfidentAnswerPrompt(input: {
  company: CompanyPrep;
  question: Question;
  profile: ResumeProfile;
  text: string;
}): { system: string; user: string } {
  const user = [
    formatCompanyForPrompt(input.company),
    "",
    formatProfileForPrompt(input.profile),
    "",
    `Question:\n${input.question.text}`,
    "",
    "Answer to refine (same facts, warmer confident tone):",
    input.text || "(empty)",
  ].join("\n");
  return {
    system: `${COACH_RULES}\nReturn only the revised answer text.`,
    user,
  };
}

export function questionsToAskPrompt(input: {
  company: CompanyPrep;
  profile: ResumeProfile;
  count: number;
}): { system: string; user: string } {
  const user = [
    formatCompanyForPrompt(input.company),
    "",
    formatProfileForPrompt(input.profile),
    "",
    `Task: Write ${input.count} sharp, respectful questions the candidate should ask interviewers.`,
    "Make them specific to this company/role, not generic.",
  ].join("\n");
  return {
    system: `${COACH_RULES}\nReturn a numbered list only.`,
    user,
  };
}

export function sectionOutlinePrompt(input: {
  company: CompanyPrep;
  profile: ResumeProfile;
}): { system: string; user: string } {
  const user = [
    formatCompanyForPrompt(input.company),
    "",
    formatProfileForPrompt(input.profile),
    "",
    "Task: Outline likely interview themes and prep focus areas as a short checklist.",
  ].join("\n");
  return { system: COACH_RULES, user };
}

export function companySpecificQuestionsPrompt(input: {
  company: CompanyPrep;
  profile: ResumeProfile;
  count: number;
}): { system: string; user: string } {
  const user = [
    formatCompanyForPrompt(input.company),
    "",
    formatProfileForPrompt(input.profile),
    "",
    `Task: Generate ${input.count} company-specific interview questions the candidate might face.`,
    'Return JSON only: an array of objects with keys: "text" (string), "category" (one of: company_specific, why_company, technical, behavioral), "importance" (low|medium|high).',
    "Do not include markdown fences.",
  ].join("\n");
  return {
    system: `${COACH_RULES}\nOutput valid JSON only.`,
    user,
  };
}

export function projectRankingPrompt(input: {
  company: CompanyPrep;
  projects: ProjectSnapshot[];
  profile: ResumeProfile;
}): { system: string; user: string } {
  const projectsBlock = input.projects
    .map((p) => formatProjectSnapshotDetailed(p))
    .join("\n\n---\n\n");
  const user = [
    formatCompanyForPrompt(input.company),
    "",
    formatProfileForPrompt(input.profile),
    "",
    "Projects:",
    projectsBlock || "(none)",
    "",
    `Task: For EACH project id, return JSON only: an array of objects with keys:
- projectId (string, must match input)
- relevanceScore (number 0-100)
- reason (string)
- talkingPoints (string array, 3-6 items)
- supportedQuestions (string array, 3-6 items)
- emphasize (string: what to emphasize in interviews)
- starOutline (string: compact STAR guidance)
- technicalHighlights (string array)
- outcomeHighlights (string array)
Rules: stay truthful to snapshots; if a project is weak fit, say so with a lower score.`,
    "Do not include markdown fences.",
  ].join("\n");
  return {
    system: `${COACH_RULES}\nOutput valid JSON only.`,
    user,
  };
}
