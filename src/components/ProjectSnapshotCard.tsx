import type { ProjectSnapshot } from "../types";

export function ProjectSnapshotCard({
  project,
  onEdit,
}: {
  project: ProjectSnapshot;
  onEdit?: () => void;
}) {
  return (
    <article className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-slate-900">{project.title}</h3>
          <p className="mt-1 text-sm leading-relaxed text-slate-600">{project.shortDescription}</p>
        </div>
        {onEdit ? (
          <button
            type="button"
            onClick={onEdit}
            className="shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold text-indigo-700 ring-1 ring-indigo-200 hover:bg-indigo-50"
          >
            Edit
          </button>
        ) : null}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {project.tags.map((t) => (
          <span
            key={t}
            className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700"
          >
            {t}
          </span>
        ))}
      </div>
      <dl className="mt-4 grid gap-3 text-sm text-slate-700">
        <div>
          <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Goals</dt>
          <dd className="mt-1">
            <ul className="list-disc space-y-1 pl-5">
              {project.goals.map((g) => (
                <li key={g}>{g}</li>
              ))}
            </ul>
          </dd>
        </div>
        <div>
          <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Tech stack
          </dt>
          <dd className="mt-1">{project.techStack.join(", ") || "—"}</dd>
        </div>
      </dl>
    </article>
  );
}
