import { useState } from "react";
import type { CompanyPrep, ProjectRecommendation, ProjectSnapshot } from "../types";
import { useAppState } from "../context/AppStateContext";

export function ProjectRecommendationCard({
  company,
  recommendation,
  snapshot,
}: {
  company: CompanyPrep;
  recommendation: ProjectRecommendation;
  snapshot?: ProjectSnapshot;
}) {
  const { runAi } = useAppState();
  const [output, setOutput] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run(kind: "blurb" | "pitch") {
    setError(null);
    setBusy(kind);
    try {
      const question = {
        id: "synthetic",
        companyPrepId: company.id,
        text:
          kind === "blurb"
            ? `Explain ${snapshot?.title ?? "this project"} in an interview-ready way.`
            : "Tell me about a project you are proud of.",
        category: "project_based" as const,
        importance: "high" as const,
        status: "drafted" as const,
        linkedProjectId: recommendation.projectId,
        roughAnswer: snapshot?.shortDescription ?? "",
        polishedAnswer: "",
        notes: "",
      };
      const res =
        kind === "blurb"
          ? await runAi({ kind: "star_answer", company, question, project: snapshot })
          : await runAi({ kind: "rewrite_polished", company, question });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setOutput(
        res.usedMock ? `${res.text}\n\n(Mock coach — add an OpenAI key in Settings for live help.)` : res.text,
      );
    } finally {
      setBusy(null);
    }
  }

  return (
    <article className="rounded-2xl border border-indigo-100 bg-gradient-to-b from-white to-indigo-50/40 p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wide text-indigo-700">
            Recommended project
          </div>
          <h3 className="mt-1 text-lg font-semibold text-slate-900">
            {snapshot?.title ?? "Unknown project"}
          </h3>
          <p className="mt-1 text-sm text-slate-600">{recommendation.reason}</p>
        </div>
        <div className="rounded-full bg-white px-3 py-1 text-sm font-semibold text-indigo-800 ring-1 ring-indigo-100">
          {Math.round(recommendation.relevanceScore)} / 100
        </div>
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Emphasize
          </div>
          <p className="mt-1 text-sm text-slate-800">{recommendation.emphasize}</p>
        </div>
        <div>
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            STAR outline
          </div>
          <p className="mt-1 whitespace-pre-line text-sm text-slate-800">
            {recommendation.starOutline}
          </p>
        </div>
      </div>

      <div className="mt-4">
        <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          Talking points
        </div>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-800">
          {recommendation.talkingPoints.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Questions this can answer
          </div>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-800">
            {recommendation.supportedQuestions.map((q) => (
              <li key={q}>{q}</li>
            ))}
          </ul>
        </div>
        <div>
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Technical + outcomes
          </div>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-800">
            {[...recommendation.technicalHighlights, ...recommendation.outcomeHighlights].map(
              (x) => (
                <li key={x}>{x}</li>
              ),
            )}
          </ul>
        </div>
      </div>

      {error ? (
        <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-900">
          {error}
        </div>
      ) : null}

      <div className="mt-5 flex flex-wrap gap-2">
        <button
          type="button"
          className="rounded-xl bg-white px-3 py-2 text-sm font-semibold text-indigo-800 ring-1 ring-indigo-200 hover:bg-indigo-50 disabled:opacity-50"
          disabled={busy !== null}
          onClick={() => void run("blurb")}
        >
          {busy === "blurb" ? "Working…" : "Interview-ready blurb"}
        </button>
        <button
          type="button"
          className="rounded-xl bg-indigo-600 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-50"
          disabled={busy !== null}
          onClick={() => void run("pitch")}
        >
          {busy === "pitch" ? "Working…" : "Polish a pitch"}
        </button>
      </div>

      {output ? (
        <pre className="mt-4 max-h-48 overflow-auto whitespace-pre-wrap rounded-xl bg-slate-900/90 p-3 text-xs leading-relaxed text-slate-50">
          {output}
        </pre>
      ) : null}
    </article>
  );
}
