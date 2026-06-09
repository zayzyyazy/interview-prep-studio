import type { CompanyStatus } from "../types";
import { STATUS_LABEL } from "../context/AppStateContext";

const FILTERS: Array<CompanyStatus | "all"> = [
  "all",
  "not_started",
  "in_progress",
  "ready",
  "done",
];

export function FilterBar({
  active,
  onChange,
  sort,
  onSortChange,
}: {
  active: CompanyStatus | "all";
  onChange: (f: CompanyStatus | "all") => void;
  sort: "interview_date" | "progress" | "importance";
  onSortChange: (s: "interview_date" | "progress" | "importance") => void;
}) {
  return (
    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex flex-wrap gap-2">
        {FILTERS.map((f) => {
          const label = f === "all" ? "All" : STATUS_LABEL[f];
          const selected = active === f;
          return (
            <button
              key={f}
              type="button"
              onClick={() => onChange(f)}
              className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition ${
                selected
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50"
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>
      <div className="flex items-center gap-2 text-sm text-slate-600">
        <span className="whitespace-nowrap">Sort by</span>
        <select
          value={sort}
          onChange={(e) =>
            onSortChange(e.target.value as "interview_date" | "progress" | "importance")
          }
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-800 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
        >
          <option value="interview_date">Interview date</option>
          <option value="progress">Progress</option>
          <option value="importance">Importance</option>
        </select>
      </div>
    </div>
  );
}
