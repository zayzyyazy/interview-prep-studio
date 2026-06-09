import type { WorkspaceSectionId } from "../types";
import { WORKSPACE_SECTIONS } from "../constants/workspace";

export function WorkspaceTabs({
  active,
  onChange,
}: {
  active: WorkspaceSectionId;
  onChange: (id: WorkspaceSectionId) => void;
}) {
  return (
    <nav className="flex w-full flex-col gap-1 rounded-2xl border border-slate-200 bg-white p-2 shadow-sm lg:w-64">
      {WORKSPACE_SECTIONS.map((s) => {
        const selected = active === s.id;
        return (
          <button
            key={s.id}
            type="button"
            onClick={() => onChange(s.id)}
            className={`rounded-xl px-3 py-2 text-left text-sm transition ${
              selected
                ? "bg-indigo-600 text-white shadow-sm"
                : "text-slate-700 hover:bg-slate-50"
            }`}
          >
            <div className="font-semibold">{s.label}</div>
            <div
              className={`mt-0.5 text-xs ${selected ? "text-indigo-100" : "text-slate-500"}`}
            >
              {s.description}
            </div>
          </button>
        );
      })}
    </nav>
  );
}
