import { useEffect, useState } from "react";
import type { ProjectSnapshot } from "../types";
import { newId } from "../utils/id";

function linesToArr(s: string): string[] {
  return s
    .split("\n")
    .map((x) => x.trim())
    .filter(Boolean);
}

function arrToLines(a: string[]): string {
  return a.join("\n");
}

function emptyProject(): ProjectSnapshot {
  return {
    id: newId("proj"),
    title: "",
    shortDescription: "",
    goals: [],
    features: [],
    techStack: [],
    challenges: [],
    outcomes: [],
    lessons: [],
    tags: [],
  };
}

export function ProjectEditorModal({
  open,
  initial,
  onClose,
  onSave,
  onDelete,
}: {
  open: boolean;
  initial: ProjectSnapshot | null;
  onClose: () => void;
  onSave: (p: ProjectSnapshot) => void;
  onDelete?: (id: string) => void;
}) {
  const [form, setForm] = useState<ProjectSnapshot>(emptyProject());

  useEffect(() => {
    if (open) {
      setForm(initial ? { ...initial } : emptyProject());
    }
  }, [open, initial]);

  if (!open) return null;

  const isEdit = Boolean(initial);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl ring-1 ring-slate-200">
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-lg font-semibold text-slate-900">
            {isEdit ? "Edit project snapshot" : "New project snapshot"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-2 py-1 text-sm text-slate-500 hover:bg-slate-100"
          >
            Close
          </button>
        </div>

        <form
          className="mt-4 space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (!form.title.trim()) return;
            onSave({
              ...form,
              title: form.title.trim(),
              shortDescription: form.shortDescription.trim(),
            });
            onClose();
          }}
        >
          <label className="block text-sm font-medium text-slate-700">
            Id
            <input
              value={form.id}
              onChange={(e) => setForm({ ...form, id: e.target.value.trim() })}
              disabled={isEdit}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm shadow-sm disabled:bg-slate-50"
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Title
            <input
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm shadow-sm"
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Short description
            <textarea
              value={form.shortDescription}
              onChange={(e) => setForm({ ...form, shortDescription: e.target.value })}
              rows={3}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm shadow-sm"
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Goals (one per line)
            <textarea
              value={arrToLines(form.goals)}
              onChange={(e) => setForm({ ...form, goals: linesToArr(e.target.value) })}
              rows={3}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm shadow-sm"
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Features (one per line)
            <textarea
              value={arrToLines(form.features)}
              onChange={(e) => setForm({ ...form, features: linesToArr(e.target.value) })}
              rows={3}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm shadow-sm"
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Tech stack (comma-separated)
            <input
              value={form.techStack.join(", ")}
              onChange={(e) =>
                setForm({
                  ...form,
                  techStack: e.target.value
                    .split(",")
                    .map((s) => s.trim())
                    .filter(Boolean),
                })
              }
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm shadow-sm"
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Challenges (one per line)
            <textarea
              value={arrToLines(form.challenges)}
              onChange={(e) => setForm({ ...form, challenges: linesToArr(e.target.value) })}
              rows={3}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm shadow-sm"
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Outcomes (one per line)
            <textarea
              value={arrToLines(form.outcomes)}
              onChange={(e) => setForm({ ...form, outcomes: linesToArr(e.target.value) })}
              rows={3}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm shadow-sm"
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Lessons (one per line)
            <textarea
              value={arrToLines(form.lessons)}
              onChange={(e) => setForm({ ...form, lessons: linesToArr(e.target.value) })}
              rows={2}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm shadow-sm"
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Tags (comma-separated)
            <input
              value={form.tags.join(", ")}
              onChange={(e) =>
                setForm({
                  ...form,
                  tags: e.target.value
                    .split(",")
                    .map((s) => s.trim())
                    .filter(Boolean),
                })
              }
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm shadow-sm"
            />
          </label>

          <div className="flex flex-wrap justify-between gap-2 pt-2">
            {isEdit && onDelete ? (
              <button
                type="button"
                onClick={() => {
                  if (window.confirm("Delete this project snapshot?")) {
                    onDelete(form.id);
                    onClose();
                  }
                }}
                className="rounded-xl px-4 py-2 text-sm font-semibold text-rose-800 ring-1 ring-rose-200 hover:bg-rose-50"
              >
                Delete
              </button>
            ) : (
              <span />
            )}
            <div className="flex gap-2">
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
                Save project
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
