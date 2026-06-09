import { useEffect, useMemo, useState } from "react";
import type { CompanyImportance, CompanyPrep, CompanyStatus } from "../types";

const emptyCompany = (): Omit<
  CompanyPrep,
  "id" | "createdAt" | "updatedAt" | "progress"
> => ({
  companyName: "",
  roleTitle: "",
  jobDescription: "",
  companyNotes: "",
  interviewDate: null,
  status: "not_started",
  importance: "medium",
  aiSummaryPlaceholder: "",
  likelyInterviewThemes: [],
  myStoryDraft: "",
  companySnapshotNotes: "",
  roleSnapshotNotes: "",
  practiceNotes: "",
});

export function CompanyForm({
  open,
  mode,
  initial,
  onClose,
  onSubmit,
}: {
  open: boolean;
  mode: "create" | "edit";
  initial?: CompanyPrep | null;
  onClose: () => void;
  onSubmit: (values: Omit<CompanyPrep, "id" | "createdAt" | "updatedAt" | "progress">) => void;
}) {
  const defaults = useMemo(() => {
    if (mode === "edit" && initial) {
      const { id: _id, createdAt: _c, updatedAt: _u, progress: _p, ...rest } = initial;
      return rest;
    }
    return emptyCompany();
  }, [initial, mode]);

  const [form, setForm] =
    useState<Omit<CompanyPrep, "id" | "createdAt" | "updatedAt" | "progress">>(defaults);

  useEffect(() => {
    if (open) {
      setForm(defaults);
    }
  }, [open, defaults]);

  if (!open) return null;

  const themesText = form.likelyInterviewThemes.join(", ");

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm">
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl ring-1 ring-slate-200">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              {mode === "create" ? "New interview target" : "Edit company info"}
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Keep notes lightweight—you can refine inside the workspace.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-2 py-1 text-sm text-slate-500 hover:bg-slate-100"
          >
            Close
          </button>
        </div>

        <form
          className="mt-5 space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit(form);
            onClose();
          }}
        >
          <label className="block text-sm font-medium text-slate-700">
            Company name
            <input
              required
              value={form.companyName}
              onChange={(e) => setForm({ ...form, companyName: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Role title
            <input
              required
              value={form.roleTitle}
              onChange={(e) => setForm({ ...form, roleTitle: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Job description (optional)
            <textarea
              value={form.jobDescription}
              onChange={(e) => setForm({ ...form, jobDescription: e.target.value })}
              rows={4}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Company notes (optional)
            <textarea
              value={form.companyNotes}
              onChange={(e) => setForm({ ...form, companyNotes: e.target.value })}
              rows={3}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-sm font-medium text-slate-700">
              Interview date
              <input
                type="date"
                value={form.interviewDate ?? ""}
                onChange={(e) =>
                  setForm({
                    ...form,
                    interviewDate: e.target.value ? e.target.value : null,
                  })
                }
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
              />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Importance
              <select
                value={form.importance}
                onChange={(e) =>
                  setForm({ ...form, importance: e.target.value as CompanyImportance })
                }
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </label>
          </div>
          <label className="block text-sm font-medium text-slate-700">
            Status
            <select
              value={form.status}
              onChange={(e) =>
                setForm({ ...form, status: e.target.value as CompanyStatus })
              }
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            >
              <option value="not_started">Not Started</option>
              <option value="in_progress">In Progress</option>
              <option value="ready">Ready</option>
              <option value="done">Done</option>
            </select>
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Likely themes (comma-separated)
            <input
              value={themesText}
              onChange={(e) =>
                setForm({
                  ...form,
                  likelyInterviewThemes: e.target.value
                    .split(",")
                    .map((s) => s.trim())
                    .filter(Boolean),
                })
              }
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
            >
              {mode === "create" ? "Create prep" : "Save changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
