import { useRef, useState } from "react";
import { useAppState } from "../context/AppStateContext";
import { ProjectSnapshotCard } from "../components/ProjectSnapshotCard";
import { ProjectEditorModal } from "../components/ProjectEditorModal";
import { EmptyState } from "../components/EmptyState";
import type { ProjectSnapshot } from "../types";

export function ProjectsPage() {
  const { data, importProjectSnapshotsJson, upsertProjectSnapshot, deleteProjectSnapshot } =
    useAppState();
  const inputRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<ProjectSnapshot | null>(null);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Projects / Background</h1>
          <p className="mt-1 max-w-3xl text-sm leading-relaxed text-slate-600">
            This is your bridge to{" "}
            <span className="font-medium text-slate-800">HOS Project Explainer</span>. Import the same
            JSON shape Explainer exports so Interview Prep Studio can recommend real talking points per
            company.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditing(null);
            setEditorOpen(true);
          }}
          className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
        >
          Add project manually
        </button>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-sm font-semibold text-slate-900">Import Project Explainer JSON</div>
            <p className="mt-1 text-sm text-slate-600">
              Choose a <code className="rounded bg-slate-100 px-1">.json</code> file containing an array
              of project snapshots. Existing IDs will be updated; new IDs will be added. A valid
              example lives in the repo as{" "}
              <code className="rounded bg-slate-100 px-1">sample-project-explainer-import.json</code>.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <input
              ref={inputRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const text = await file.text();
                const result = importProjectSnapshotsJson(text);
                setMessage(
                  result.error
                    ? result.error
                    : `Imported ${result.imported} project snapshot(s). Recommendations refreshed.`,
                );
                e.target.value = "";
              }}
            />
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
            >
              Import JSON
            </button>
          </div>
        </div>
        {message ? (
          <div className="mt-4 rounded-xl bg-slate-50 px-3 py-2 text-sm text-slate-800 ring-1 ring-slate-200">
            {message}
          </div>
        ) : null}
      </div>

      {data.projectSnapshots.length === 0 ? (
        <EmptyState
          title="No project snapshots yet"
          description="Seed data loads on first launch, or import JSON / add a project manually."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {data.projectSnapshots.map((p) => (
            <ProjectSnapshotCard
              key={p.id}
              project={p}
              onEdit={() => {
                setEditing(p);
                setEditorOpen(true);
              }}
            />
          ))}
        </div>
      )}

      <ProjectEditorModal
        open={editorOpen}
        initial={editing}
        onClose={() => setEditorOpen(false)}
        onSave={(p) => upsertProjectSnapshot(p)}
        onDelete={deleteProjectSnapshot}
      />
    </div>
  );
}
