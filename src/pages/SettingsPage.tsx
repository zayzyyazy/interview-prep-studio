import { useEffect, useMemo, useRef, useState } from "react";
import { useAppState } from "../context/AppStateContext";
import { testOpenAiConnection } from "../services/openaiChat";
import { DEFAULT_OPENAI_MODEL } from "../services/persistedStore";
import type { AiProviderStatus } from "../types";

function maskKey(key: string): string {
  const t = key.trim();
  if (!t) return "Not set";
  if (t.length <= 8) return "················";
  return `················${t.slice(-4)}`;
}

function statusLabel(
  configured: boolean,
  lastOk: boolean | null,
  lastAt: string | null,
): { label: AiProviderStatus; text: string } {
  if (!configured) return { label: "not_configured", text: "Not configured" };
  if (lastOk === true) return { label: "test_ok", text: "Test successful" };
  if (lastOk === false) return { label: "test_failed", text: "Test failed" };
  if (lastAt) return { label: "configured", text: "Configured (not tested this session)" };
  return { label: "configured", text: "Configured" };
}

export function SettingsPage() {
  const {
    settings,
    profile,
    updateSettings,
    updateProfile,
    resetToSampleData,
    exportFullStoreJson,
    importFullStoreJson,
    persistenceKind,
  } = useAppState();

  const [apiKeyDraft, setApiKeyDraft] = useState("");
  const [modelDraft, setModelDraft] = useState(settings.openaiModel);
  const [testBusy, setTestBusy] = useState(false);
  const [testMessage, setTestMessage] = useState<string | null>(null);
  const [dataActionMessage, setDataActionMessage] = useState<{
    tone: "ok" | "error";
    text: string;
  } | null>(null);
  const resumeInputRef = useRef<HTMLInputElement>(null);
  const importStoreRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setModelDraft(settings.openaiModel);
  }, [settings.openaiModel]);

  const status = useMemo(
    () => statusLabel(Boolean(settings.openaiApiKey.trim()), settings.openaiLastTestOk, settings.openaiLastTestAt),
    [settings.openaiApiKey, settings.openaiLastTestOk, settings.openaiLastTestAt],
  );

  const strengthsText = profile.strengths.join("\n");
  const rolesText = profile.targetRoles.join(", ");
  const interestsText = profile.interests.join(", ");

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Settings</h1>
        <p className="mt-1 text-sm text-slate-600">
          Persistence:{" "}
          <span className="font-medium text-slate-800">
            {persistenceKind === "tauri_file"
              ? "Desktop file in your app data folder (recommended)."
              : "Browser localStorage (web preview)."}
          </span>
        </p>
      </div>

      <section className="rounded-2xl border border-indigo-100 bg-indigo-50/50 p-5 shadow-sm">
        <h2 className="text-sm font-semibold text-indigo-950">Quick tips</h2>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-slate-800">
          <li>
            <span className="font-medium">OpenAI API key</span> is stored only in your local data file
            (or browser storage in web preview). It is masked in this screen and is not written to the
            developer console by this app.
          </li>
          <li>
            <span className="font-medium">Project summaries</span> should match the JSON you export from{" "}
            <span className="font-medium">HOS Project Explainer</span> (array of projects). Import them
            under <span className="font-medium">Projects / Background</span>.
          </li>
          <li>
            <span className="font-medium">Resume and background</span> fields below help the coach
            tailor answers to your real experience—keep them honest and specific.
          </li>
        </ul>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-base font-semibold text-slate-900">OpenAI</h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          Keys are saved only in your local store on this device. They are masked in the UI and are
          never written to the console.
        </p>
        <div className="mt-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-950">
          Stored locally on this device — treat this machine like a trusted personal workspace.
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <label className="block text-sm font-medium text-slate-700">
            API key
            <div className="mt-1 text-xs text-slate-500">Saved: {maskKey(settings.openaiApiKey)}</div>
            <input
              type="password"
              autoComplete="off"
              value={apiKeyDraft}
              onChange={(e) => setApiKeyDraft(e.target.value)}
              placeholder="Paste a new key to replace the saved key"
              className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Model
            <input
              value={modelDraft}
              onChange={(e) => setModelDraft(e.target.value)}
              placeholder={DEFAULT_OPENAI_MODEL}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />
          </label>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <div className="text-sm">
            <span className="font-medium text-slate-700">Status: </span>
            <span
              className={
                status.label === "test_ok"
                  ? "text-emerald-700"
                  : status.label === "test_failed"
                    ? "text-rose-700"
                    : "text-slate-700"
              }
            >
              {status.text}
            </span>
          </div>
        </div>

        {testMessage ? (
          <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800">
            {testMessage}
          </div>
        ) : null}

        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            disabled={testBusy}
            className="rounded-xl bg-white px-4 py-2 text-sm font-semibold text-indigo-800 ring-1 ring-indigo-200 hover:bg-indigo-50 disabled:opacity-50"
            onClick={async () => {
              const key = apiKeyDraft.trim() || settings.openaiApiKey.trim();
              const model = modelDraft.trim() || DEFAULT_OPENAI_MODEL;
              if (!key) {
                setTestMessage("Add an API key before testing.");
                return;
              }
              setTestBusy(true);
              setTestMessage(null);
              const res = await testOpenAiConnection(key, model);
              updateSettings({
                openaiLastTestAt: new Date().toISOString(),
                openaiLastTestOk: res.ok,
              });
              setTestMessage(res.ok ? "Connection OK." : res.error);
              setTestBusy(false);
            }}
          >
            {testBusy ? "Testing…" : "Test connection"}
          </button>
          <button
            type="button"
            className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
            onClick={() => {
              const nextKey = apiKeyDraft.trim() ? apiKeyDraft.trim() : settings.openaiApiKey;
              updateSettings({
                openaiApiKey: nextKey,
                openaiModel: modelDraft.trim() || DEFAULT_OPENAI_MODEL,
              });
              setApiKeyDraft("");
              setTestMessage("Saved OpenAI settings.");
            }}
          >
            Save
          </button>
          <button
            type="button"
            className="rounded-xl px-4 py-2 text-sm font-semibold text-rose-800 ring-1 ring-rose-200 hover:bg-rose-50"
            onClick={() => {
              updateSettings({ openaiApiKey: "", openaiLastTestOk: null, openaiLastTestAt: null });
              setApiKeyDraft("");
              setTestMessage("Cleared API key.");
            }}
          >
            Clear API key
          </button>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-base font-semibold text-slate-900">Resume / background</h2>
        <p className="mt-2 text-sm text-slate-600">
          Paste text or upload a simple <code className="rounded bg-slate-100 px-1">.txt</code> /{" "}
          <code className="rounded bg-slate-100 px-1">.md</code> /{" "}
          <code className="rounded bg-slate-100 px-1">.json</code> file. JSON may include partial fields
          matching the profile shape.
        </p>

        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <label className="block text-sm font-medium text-slate-700 md:col-span-2">
            Resume / background text
            <textarea
              value={profile.resumeText}
              onChange={(e) => updateProfile({ resumeText: e.target.value })}
              rows={8}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Short bio
            <textarea
              value={profile.shortBio}
              onChange={(e) => updateProfile({ shortBio: e.target.value })}
              rows={3}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Experience summary
            <textarea
              value={profile.experienceSummary}
              onChange={(e) => updateProfile({ experienceSummary: e.target.value })}
              rows={3}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />
          </label>
          <label className="block text-sm font-medium text-slate-700 md:col-span-2">
            Strengths (one per line)
            <textarea
              value={strengthsText}
              onChange={(e) =>
                updateProfile({
                  strengths: e.target.value
                    .split("\n")
                    .map((s) => s.trim())
                    .filter(Boolean),
                })
              }
              rows={4}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Target roles (comma-separated)
            <input
              value={rolesText}
              onChange={(e) =>
                updateProfile({
                  targetRoles: e.target.value
                    .split(",")
                    .map((s) => s.trim())
                    .filter(Boolean),
                })
              }
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Interests (comma-separated)
            <input
              value={interestsText}
              onChange={(e) =>
                updateProfile({
                  interests: e.target.value
                    .split(",")
                    .map((s) => s.trim())
                    .filter(Boolean),
                })
              }
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />
          </label>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <input
            ref={resumeInputRef}
            type="file"
            accept=".txt,.md,.json,text/plain,text/markdown,application/json"
            className="hidden"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              const text = await file.text();
              if (file.name.endsWith(".json")) {
                try {
                  const j = JSON.parse(text) as Record<string, unknown>;
                  updateProfile({
                    resumeText: typeof j.resumeText === "string" ? j.resumeText : text,
                    shortBio: typeof j.shortBio === "string" ? j.shortBio : profile.shortBio,
                    experienceSummary:
                      typeof j.experienceSummary === "string"
                        ? j.experienceSummary
                        : profile.experienceSummary,
                    strengths: Array.isArray(j.strengths)
                      ? j.strengths.filter((x): x is string => typeof x === "string")
                      : profile.strengths,
                    targetRoles: Array.isArray(j.targetRoles)
                      ? j.targetRoles.filter((x): x is string => typeof x === "string")
                      : profile.targetRoles,
                    interests: Array.isArray(j.interests)
                      ? j.interests.filter((x): x is string => typeof x === "string")
                      : profile.interests,
                  });
                } catch {
                  updateProfile({ resumeText: text });
                }
              } else {
                updateProfile({ resumeText: text });
              }
              e.target.value = "";
            }}
          />
          <button
            type="button"
            onClick={() => resumeInputRef.current?.click()}
            className="rounded-xl bg-white px-4 py-2 text-sm font-semibold text-slate-800 ring-1 ring-slate-200 hover:bg-slate-50"
          >
            Upload .txt / .md / .json
          </button>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-base font-semibold text-slate-900">Project summary import</h2>
        <p className="mt-2 text-sm text-slate-600">
          Import JSON from HOS Project Explainer on the{" "}
          <span className="font-medium">Projects / Background</span> page. You can also add or edit
          projects there.
        </p>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-base font-semibold text-slate-900">Data management</h2>
        <p className="mt-2 text-sm text-slate-600">
          Export creates a single JSON file with companies, questions, projects, recommendations,
          profile, and settings (including your API key). Keep exports private.
        </p>
        {dataActionMessage ? (
          <div
            className={`mt-3 rounded-xl px-3 py-2 text-sm ${
              dataActionMessage.tone === "ok"
                ? "border border-emerald-200 bg-emerald-50 text-emerald-950"
                : "border border-rose-200 bg-rose-50 text-rose-950"
            }`}
          >
            {dataActionMessage.text}
          </div>
        ) : null}
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
            onClick={() => {
              const blob = new Blob([exportFullStoreJson()], { type: "application/json" });
              const url = URL.createObjectURL(blob);
              const a = document.createElement("a");
              a.href = url;
              a.download = `interview-prep-studio-export-${Date.now()}.json`;
              a.click();
              URL.revokeObjectURL(url);
              setDataActionMessage({
                tone: "ok",
                text: "Export downloaded. Treat the file as private—it can include your API key.",
              });
            }}
          >
            Export all data (JSON)
          </button>
          <input
            ref={importStoreRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              const text = await file.text();
              const res = importFullStoreJson(text);
              setDataActionMessage(
                res.ok
                  ? { tone: "ok", text: "Import successful. Your workspace was replaced with the file contents." }
                  : { tone: "error", text: res.error },
              );
              e.target.value = "";
            }}
          />
          <button
            type="button"
            onClick={() => importStoreRef.current?.click()}
            className="rounded-xl bg-white px-4 py-2 text-sm font-semibold text-slate-800 ring-1 ring-slate-200 hover:bg-slate-50"
          >
            Import all data (JSON)
          </button>
          <button
            type="button"
            className="rounded-xl bg-white px-4 py-2 text-sm font-semibold text-rose-800 ring-1 ring-rose-200 hover:bg-rose-50"
            onClick={() => {
              const step1 = window.confirm(
                "Reset to built-in sample data? This will erase ALL local prep for this app on this device (companies, questions, projects, settings, and API key).",
              );
              if (!step1) return;
              const step2 = window.confirm(
                "Second confirmation: your current data will be permanently replaced with sample data. Cancel now if you are unsure.",
              );
              if (!step2) return;
              void resetToSampleData().then(() =>
                setDataActionMessage({
                  tone: "ok",
                  text: "Sample data loaded. Your previous local store was cleared.",
                }),
              );
            }}
          >
            Reset to sample data
          </button>
        </div>
      </section>
    </div>
  );
}
