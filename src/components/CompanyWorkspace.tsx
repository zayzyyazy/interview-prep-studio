import { useMemo, useState } from "react";
import type { CompanyPrep, WorkspaceSectionId } from "../types";
import { WORKSPACE_SECTIONS } from "../constants/workspace";
import { useAppState } from "../context/AppStateContext";
import { parseGeneratedQuestionsJson } from "../utils/parseGeneratedQuestions";
import { CompanyStatusBadge } from "./StatusBadge";
import { ProgressBar } from "./ProgressBar";
import { WorkspaceTabs } from "./WorkspaceTabs";
import { QuestionList } from "./QuestionList";
import { ProjectRecommendationCard } from "./ProjectRecommendationCard";
import { CompanyForm } from "./CompanyForm";
import { filterQuestionsForSection } from "../utils/questionFilters";

function userEditedSnapshotFields(c: CompanyPrep): boolean {
  const companyTouched =
    (c.companySnapshotOrigin ?? "user") === "user" && Boolean(c.companySnapshotNotes.trim());
  const roleTouched =
    (c.roleSnapshotOrigin ?? "user") === "user" && Boolean(c.roleSnapshotNotes.trim());
  return companyTouched || roleTouched;
}

function defaultCategory(section: WorkspaceSectionId) {
  switch (section) {
    case "behavioral":
      return "behavioral" as const;
    case "technical":
      return "technical" as const;
    case "company_specific":
      return "company_specific" as const;
    case "ask_them":
      return "questions_to_ask" as const;
    case "weak_spots":
      return "weak_spots" as const;
    case "draft_answers":
    case "polished_answers":
      return "behavioral" as const;
    default:
      return "about_me" as const;
  }
}

export function CompanyWorkspace({
  companyId,
  onBack,
}: {
  companyId: string;
  onBack: () => void;
}) {
  const {
    data,
    updateCompany,
    addQuestion,
    refreshRecommendations,
    runAi,
    aiGlobalBusy,
    aiGlobalError,
    clearAiGlobalError,
    generateFullPrep,
    regenerateCompanySnapshot,
    regenerateRoleSnapshot,
    regenerateAiInterviewQuestions,
    regenerateAiDraftAnswers,
  } = useAppState();
  const [section, setSection] = useState<WorkspaceSectionId>("overview");
  const [editOpen, setEditOpen] = useState(false);
  const [overviewBusy, setOverviewBusy] = useState<string | null>(null);
  const [overviewError, setOverviewError] = useState<string | null>(null);
  const [prepBusy, setPrepBusy] = useState<string | null>(null);
  const [prepError, setPrepError] = useState<string | null>(null);

  const company = data.companies.find((c) => c.id === companyId);
  const questions = useMemo(
    () => data.questions.filter((q) => q.companyPrepId === companyId),
    [data.questions, companyId],
  );
  const recommendations = useMemo(
    () =>
      data.recommendations
        .filter((r) => r.companyPrepId === companyId)
        .sort((a, b) => b.relevanceScore - a.relevanceScore),
    [data.recommendations, companyId],
  );

  if (!company) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-slate-600">
        Company not found.
        <div className="mt-4">
          <button
            type="button"
            onClick={onBack}
            className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white"
          >
            Back to dashboard
          </button>
        </div>
      </div>
    );
  }

  const sectionQuestions = filterQuestionsForSection(questions, section);
  const sectionMeta = WORKSPACE_SECTIONS.find((s) => s.id === section);

  return (
    <div className="space-y-6">
      {aiGlobalError ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
          <span>{aiGlobalError}</span>
          <button
            type="button"
            onClick={() => clearAiGlobalError()}
            className="rounded-lg bg-white px-3 py-1 text-xs font-semibold text-amber-900 ring-1 ring-amber-200 hover:bg-amber-100"
          >
            Dismiss
          </button>
        </div>
      ) : null}

      {prepError ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-950">
          <span>{prepError}</span>
          <button
            type="button"
            onClick={() => setPrepError(null)}
            className="rounded-lg bg-white px-3 py-1 text-xs font-semibold text-rose-900 ring-1 ring-rose-200 hover:bg-rose-100"
          >
            Dismiss
          </button>
        </div>
      ) : null}

      {prepBusy ? (
        <div className="rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-3 text-sm font-medium text-indigo-950">
          {prepBusy}
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="text-sm font-semibold text-indigo-700 hover:text-indigo-900"
        >
          ← Back to dashboard
        </button>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setEditOpen(true)}
            className="rounded-xl bg-white px-3 py-2 text-sm font-semibold text-slate-800 ring-1 ring-slate-200 hover:bg-slate-50"
          >
            Edit company info
          </button>
          <button
            type="button"
            disabled={aiGlobalBusy || prepBusy !== null}
            onClick={async () => {
              setPrepError(null);
              if (userEditedSnapshotFields(company)) {
                const ok = window.confirm(
                  "Replace your company and role snapshot notes with new AI-generated content? (Your other notes and manual questions are kept.)",
                );
                if (!ok) return;
              }
              setPrepBusy("Analyzing company and preparing your interview…");
              try {
                const res = await generateFullPrep(company.id);
                if (!res.ok) setPrepError(res.error);
              } finally {
                setPrepBusy(null);
              }
            }}
            className="rounded-xl bg-emerald-600 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {prepBusy ? "Preparing…" : "Generate full prep"}
          </button>
          <button
            type="button"
            disabled={aiGlobalBusy || prepBusy !== null}
            onClick={() => void refreshRecommendations(company.id)}
            className="rounded-xl bg-indigo-600 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {aiGlobalBusy ? "Refreshing…" : "Refresh project matches"}
          </button>
        </div>
      </div>

      <header className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold text-slate-900">{company.companyName}</h1>
            <p className="mt-1 text-slate-600">{company.roleTitle}</p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <CompanyStatusBadge status={company.status} />
              <span className="text-sm text-slate-500">
                Interview:{" "}
                <span className="font-medium text-slate-800">
                  {company.interviewDate
                    ? new Date(company.interviewDate + "T12:00:00").toLocaleDateString()
                    : "Not set"}
                </span>
              </span>
            </div>
          </div>
          <label className="text-sm font-medium text-slate-700">
            Status
            <select
              value={company.status}
              onChange={(e) =>
                updateCompany(company.id, {
                  status: e.target.value as typeof company.status,
                })
              }
              className="mt-1 block rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            >
              <option value="not_started">Not Started</option>
              <option value="in_progress">In Progress</option>
              <option value="ready">Ready</option>
              <option value="done">Done</option>
            </select>
          </label>
        </div>
        <div className="mt-5">
          <ProgressBar value={company.progress} label="Prep progress" />
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,260px)_1fr]">
        <WorkspaceTabs active={section} onChange={setSection} />
        <section className="min-w-0 space-y-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">{sectionMeta?.label}</h2>
            <p className="text-sm text-slate-600">{sectionMeta?.description}</p>
          </div>

          {section === "overview" ? (
            <div className="space-y-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="text-sm font-semibold text-slate-900">Company notes</div>
                <textarea
                  value={company.companyNotes}
                  onChange={(e) => updateCompany(company.id, { companyNotes: e.target.value })}
                  rows={3}
                  className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                />
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="text-sm font-semibold text-slate-900">Role / job description</div>
                <textarea
                  value={company.jobDescription}
                  onChange={(e) =>
                    updateCompany(company.id, { jobDescription: e.target.value })
                  }
                  rows={5}
                  className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                />
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-sm font-semibold text-slate-900">AI prep outline</div>
                  <button
                    type="button"
                    disabled={overviewBusy !== null || prepBusy !== null}
                    className="rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                    onClick={async () => {
                      setOverviewError(null);
                      setOverviewBusy("outline");
                      try {
                        const res = await runAi({ kind: "section_outline", company });
                        if (!res.ok) {
                          setOverviewError(res.error);
                          return;
                        }
                        updateCompany(company.id, { aiSummaryPlaceholder: res.text });
                      } finally {
                        setOverviewBusy(null);
                      }
                    }}
                  >
                    {overviewBusy === "outline" ? "Working…" : "Generate outline"}
                  </button>
                </div>
                <textarea
                  value={company.aiSummaryPlaceholder}
                  onChange={(e) =>
                    updateCompany(company.id, { aiSummaryPlaceholder: e.target.value })
                  }
                  rows={5}
                  className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                />
              </div>

              {overviewError ? (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-900">
                  {overviewError}
                </div>
              ) : null}

              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-semibold text-slate-900">
                      Company-specific questions (AI)
                    </div>
                    <p className="mt-1 text-xs text-slate-600">
                      Adds questions to this prep. Uses your resume/profile from Settings when OpenAI
                      is configured; otherwise uses the mock generator.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={overviewBusy !== null || prepBusy !== null}
                    className="rounded-xl bg-white px-3 py-2 text-xs font-semibold text-indigo-800 ring-1 ring-indigo-200 hover:bg-indigo-50 disabled:opacity-50"
                    onClick={async () => {
                      setOverviewError(null);
                      setOverviewBusy("questions");
                      try {
                        const res = await runAi({
                          kind: "company_specific_questions",
                          company,
                          count: 6,
                        });
                        if (!res.ok) {
                          setOverviewError(res.error);
                          return;
                        }
                        const drafts = parseGeneratedQuestionsJson(res.text);
                        for (const d of drafts) {
                          addQuestion(company.id, {
                            text: d.text,
                            category: d.category,
                            importance: d.importance,
                            textOrigin: "ai",
                          });
                        }
                      } catch (e) {
                        const msg = e instanceof Error ? e.message : "Could not parse AI output.";
                        setOverviewError(msg);
                      } finally {
                        setOverviewBusy(null);
                      }
                    }}
                  >
                    {overviewBusy === "questions" ? "Working…" : "Generate questions"}
                  </button>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-semibold text-slate-900">Prep question set (AI)</div>
                    <p className="mt-1 text-xs text-slate-600">
                      Replaces only questions previously generated by AI for this company, then
                      refreshes draft answers for those questions.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={overviewBusy !== null || prepBusy !== null}
                    className="rounded-xl bg-white px-3 py-2 text-xs font-semibold text-emerald-900 ring-1 ring-emerald-200 hover:bg-emerald-50 disabled:opacity-50"
                    onClick={async () => {
                      setPrepError(null);
                      setPrepBusy("Regenerating interview questions…");
                      try {
                        const res = await regenerateAiInterviewQuestions(company.id);
                        if (!res.ok) setPrepError(res.error);
                      } finally {
                        setPrepBusy(null);
                      }
                    }}
                  >
                    Regenerate prep questions
                  </button>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-semibold text-slate-900">Draft answers (AI)</div>
                    <p className="mt-1 text-xs text-slate-600">
                      Refreshes rough drafts for AI-tagged questions only (skips &quot;questions to
                      ask them&quot;).
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={overviewBusy !== null || prepBusy !== null}
                    className="rounded-xl bg-white px-3 py-2 text-xs font-semibold text-slate-800 ring-1 ring-slate-200 hover:bg-slate-50 disabled:opacity-50"
                    onClick={async () => {
                      setPrepError(null);
                      setPrepBusy("Regenerating draft answers…");
                      try {
                        const res = await regenerateAiDraftAnswers(company.id);
                        if (!res.ok) setPrepError(res.error);
                      } finally {
                        setPrepBusy(null);
                      }
                    }}
                  >
                    Regenerate draft answers
                  </button>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="text-sm font-semibold text-slate-900">Likely interview themes</div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {company.likelyInterviewThemes.length === 0 ? (
                    <span className="text-sm text-slate-500">Add themes from Edit company info.</span>
                  ) : (
                    company.likelyInterviewThemes.map((t) => (
                      <span
                        key={t}
                        className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-900 ring-1 ring-indigo-100"
                      >
                        {t}
                      </span>
                    ))
                  )}
                </div>
              </div>
            </div>
          ) : null}

          {section === "company_snapshot" ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-sm font-semibold text-slate-900">Company snapshot</div>
                <div className="flex flex-wrap items-center gap-2">
                  {company.companySnapshotOrigin === "ai" ? (
                    <span className="rounded-full bg-violet-50 px-2.5 py-0.5 text-xs font-medium text-violet-900 ring-1 ring-violet-100">
                      Last filled by AI
                    </span>
                  ) : null}
                  <button
                    type="button"
                    disabled={prepBusy !== null}
                    className="rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                    onClick={async () => {
                      setPrepError(null);
                      if (
                        (company.companySnapshotOrigin ?? "user") === "user" &&
                        company.companySnapshotNotes.trim()
                      ) {
                        const ok = window.confirm(
                          "Replace your company snapshot with new AI-generated content?",
                        );
                        if (!ok) return;
                      }
                      setPrepBusy("Regenerating company snapshot…");
                      try {
                        const res = await regenerateCompanySnapshot(company.id);
                        if (!res.ok) setPrepError(res.error);
                      } finally {
                        setPrepBusy(null);
                      }
                    }}
                  >
                    Regenerate
                  </button>
                </div>
              </div>
              <p className="mt-1 text-sm text-slate-600">
                Capture mission, product surface area, culture signals, and recent news.
              </p>
              <textarea
                value={company.companySnapshotNotes}
                onChange={(e) =>
                  updateCompany(company.id, {
                    companySnapshotNotes: e.target.value,
                    companySnapshotOrigin: "user",
                  })
                }
                rows={10}
                className="mt-3 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
              />
            </div>
          ) : null}

          {section === "role_snapshot" ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-sm font-semibold text-slate-900">Role snapshot</div>
                <div className="flex flex-wrap items-center gap-2">
                  {company.roleSnapshotOrigin === "ai" ? (
                    <span className="rounded-full bg-violet-50 px-2.5 py-0.5 text-xs font-medium text-violet-900 ring-1 ring-violet-100">
                      Last filled by AI
                    </span>
                  ) : null}
                  <button
                    type="button"
                    disabled={prepBusy !== null}
                    className="rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                    onClick={async () => {
                      setPrepError(null);
                      if (
                        (company.roleSnapshotOrigin ?? "user") === "user" &&
                        company.roleSnapshotNotes.trim()
                      ) {
                        const ok = window.confirm(
                          "Replace your role snapshot with new AI-generated content?",
                        );
                        if (!ok) return;
                      }
                      setPrepBusy("Regenerating role snapshot…");
                      try {
                        const res = await regenerateRoleSnapshot(company.id);
                        if (!res.ok) setPrepError(res.error);
                      } finally {
                        setPrepBusy(null);
                      }
                    }}
                  >
                    Regenerate
                  </button>
                </div>
              </div>
              <p className="mt-1 text-sm text-slate-600">
                Translate the JD into signals: scope, success metrics, collaboration style.
              </p>
              <textarea
                value={company.roleSnapshotNotes}
                onChange={(e) =>
                  updateCompany(company.id, {
                    roleSnapshotNotes: e.target.value,
                    roleSnapshotOrigin: "user",
                  })
                }
                rows={10}
                className="mt-3 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
              />
            </div>
          ) : null}

          {section === "my_story" ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="text-sm font-semibold text-slate-900">My story</div>
              <p className="mt-1 text-sm text-slate-600">
                Position your arc: motivation, strengths, and what you want next—grounded in real work.
              </p>
              <textarea
                value={company.myStoryDraft}
                onChange={(e) => updateCompany(company.id, { myStoryDraft: e.target.value })}
                rows={12}
                className="mt-3 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
              />
            </div>
          ) : null}

          {section === "relevant_projects" ? (
            <div className="space-y-4">
              <p className="text-sm text-slate-600">
                Recommendations combine your saved project snapshots, this role&apos;s text, and your
                resume/background from Settings. With OpenAI configured, &quot;Refresh&quot; uses AI;
                otherwise a local heuristic fills this list.
              </p>
              {recommendations.map((rec) => (
                <ProjectRecommendationCard
                  key={rec.id}
                  company={company}
                  recommendation={rec}
                  snapshot={data.projectSnapshots.find((p) => p.id === rec.projectId)}
                />
              ))}
            </div>
          ) : null}

          {[
            "behavioral",
            "technical",
            "company_specific",
            "ask_them",
            "weak_spots",
            "draft_answers",
            "polished_answers",
          ].includes(section) ? (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm text-slate-600">
                  {section === "draft_answers" || section === "polished_answers"
                    ? "Filtered by answer status for this workspace view."
                    : "Filtered by category for this workspace section."}
                </p>
                <button
                  type="button"
                  onClick={() =>
                    addQuestion(company.id, {
                      category: defaultCategory(section),
                    })
                  }
                  className="rounded-xl bg-indigo-600 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
                >
                  Add question
                </button>
              </div>
              <QuestionList
                companyId={company.id}
                questions={sectionQuestions}
                onAdd={() =>
                  addQuestion(company.id, {
                    category: defaultCategory(section),
                  })
                }
              />
            </div>
          ) : null}

          {section === "practice" ? (
            <div className="space-y-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="text-sm font-semibold text-slate-900">Practice checklist</div>
                <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-slate-700">
                  <li>Timebox 3 polished answers to 90 seconds each.</li>
                  <li>Run one STAR story for each top project recommendation.</li>
                  <li>Read your &quot;Questions to ask them&quot; aloud.</li>
                  <li>Sleep on it, then skim weak spots only.</li>
                </ul>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="text-sm font-semibold text-slate-900">Session notes</div>
                <textarea
                  value={company.practiceNotes}
                  onChange={(e) =>
                    updateCompany(company.id, { practiceNotes: e.target.value })
                  }
                  rows={8}
                  className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                />
              </div>
            </div>
          ) : null}
        </section>
      </div>

      <CompanyForm
        open={editOpen}
        mode="edit"
        initial={company}
        onClose={() => setEditOpen(false)}
        onSubmit={(values) => updateCompany(company.id, values)}
      />
    </div>
  );
}
