import type { CompanyPrep, ProjectSnapshot, ProjectRecommendation } from "../types";
import { CompanyStatusBadge } from "./StatusBadge";
import { ProgressBar } from "./ProgressBar";

export function CompanyCard({
  company,
  importantCount,
  polishedCount,
  topProjects,
  hasProjectRecommendations,
  onOpen,
}: {
  company: CompanyPrep;
  importantCount: number;
  polishedCount: number;
  topProjects: { recommendation: ProjectRecommendation; snapshot?: ProjectSnapshot }[];
  hasProjectRecommendations: boolean;
  onOpen: () => void;
}) {
  const dateLabel = company.interviewDate
    ? new Date(company.interviewDate + "T12:00:00").toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : "No date";

  return (
    <article className="flex flex-col rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[var(--shadow-card)]">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold text-slate-900">{company.companyName}</h3>
          <p className="mt-1 text-sm text-slate-600">{company.roleTitle}</p>
        </div>
        <div className="flex flex-col items-end gap-2">
          <CompanyStatusBadge status={company.status} />
          {hasProjectRecommendations ? (
            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-800 ring-1 ring-emerald-100">
              Projects linked
            </span>
          ) : null}
        </div>
      </div>

      <div className="mt-4">
        <ProgressBar value={company.progress} label="Prep progress" />
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-3 text-sm text-slate-600">
        <div className="rounded-xl bg-slate-50 px-3 py-2">
          <dt className="text-xs font-medium text-slate-500">Interview</dt>
          <dd className="mt-0.5 font-medium text-slate-900">{dateLabel}</dd>
        </div>
        <div className="rounded-xl bg-slate-50 px-3 py-2">
          <dt className="text-xs font-medium text-slate-500">Important Qs</dt>
          <dd className="mt-0.5 font-medium text-slate-900">{importantCount}</dd>
        </div>
        <div className="rounded-xl bg-slate-50 px-3 py-2">
          <dt className="text-xs font-medium text-slate-500">Polished answers</dt>
          <dd className="mt-0.5 font-medium text-slate-900">{polishedCount}</dd>
        </div>
        <div className="rounded-xl bg-slate-50 px-3 py-2">
          <dt className="text-xs font-medium text-slate-500">Importance</dt>
          <dd className="mt-0.5 font-medium capitalize text-slate-900">
            {company.importance}
          </dd>
        </div>
      </dl>

      <div className="mt-4">
        <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          Top projects
        </div>
        <ul className="mt-2 space-y-2">
          {topProjects.length === 0 ? (
            <li className="text-sm text-slate-500">Add projects in Background to see matches.</li>
          ) : (
            topProjects.map(({ recommendation, snapshot }) => (
              <li
                key={recommendation.id}
                className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/80 px-3 py-2"
              >
                <div>
                  <div className="text-sm font-medium text-slate-900">
                    {snapshot?.title ?? "Project"}
                  </div>
                  <div className="text-xs text-slate-500">
                    Score {Math.round(recommendation.relevanceScore)}
                  </div>
                </div>
                <span className="rounded-full bg-white px-2 py-0.5 text-xs font-medium text-indigo-700 ring-1 ring-indigo-100">
                  Match
                </span>
              </li>
            ))
          )}
        </ul>
      </div>

      <div className="mt-5 flex items-center justify-end">
        <button
          type="button"
          onClick={onOpen}
          className="inline-flex items-center justify-center rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
        >
          Open Prep
        </button>
      </div>
    </article>
  );
}
