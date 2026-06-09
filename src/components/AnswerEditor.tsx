import { useState } from "react";
import type { Question, QuestionCategory, QuestionImportance, QuestionStatus } from "../types";
import {
  IMPORTANCE_LABEL,
  QUESTION_CATEGORY_LABEL,
  QUESTION_STATUS_LABEL,
  useAppState,
} from "../context/AppStateContext";
import { ImportanceBadge, QuestionStatusBadge } from "./StatusBadge";

export function AnswerEditor({
  companyId,
  question,
}: {
  companyId: string;
  question: Question;
}) {
  const { data, updateQuestion, runAi, isAiConfigured, polishQuestionWithAi } = useAppState();
  const company = data.companies.find((c) => c.id === companyId);
  const projects = data.projectSnapshots;

  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handle(task: "rewrite" | "star" | "shorten" | "confident") {
    if (!company) return;
    setError(null);
    setBusy(task);
    try {
      if (task === "rewrite") {
        const res = await runAi({ kind: "rewrite_polished", company, question });
        if (!res.ok) {
          setError(res.error);
          return;
        }
        updateQuestion(question.id, {
          polishedAnswer: res.text,
          polishedAnswerOrigin: "ai",
          status: question.roughAnswer.trim() ? "polished" : question.status,
        });
      } else if (task === "star") {
        const project = projects.find((p) => p.id === question.linkedProjectId);
        const res = await runAi({ kind: "star_answer", company, question, project });
        if (!res.ok) {
          setError(res.error);
          return;
        }
        updateQuestion(question.id, {
          polishedAnswer: res.text,
          polishedAnswerOrigin: "ai",
          status: question.roughAnswer.trim() ? "polished" : question.status,
        });
      } else if (task === "shorten") {
        const base = question.polishedAnswer.trim() || question.roughAnswer.trim();
        if (!base) {
          setError("Add a rough or polished answer to shorten.");
          return;
        }
        const res = await runAi({ kind: "shorten", company, question, text: base });
        if (!res.ok) {
          setError(res.error);
          return;
        }
        updateQuestion(question.id, {
          polishedAnswer: res.text,
          polishedAnswerOrigin: "ai",
          status: question.roughAnswer.trim() ? "polished" : question.status,
        });
      } else {
        const base = question.polishedAnswer.trim() || question.roughAnswer.trim();
        if (!base) {
          setError("Add a rough or polished answer first.");
          return;
        }
        const res = await runAi({ kind: "more_confident", company, question, text: base });
        if (!res.ok) {
          setError(res.error);
          return;
        }
        updateQuestion(question.id, {
          polishedAnswer: res.text,
          polishedAnswerOrigin: "ai",
          status: question.roughAnswer.trim() ? "polished" : question.status,
        });
      }
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50/60 p-4">
      <div className="grid gap-3 md:grid-cols-3">
        <label className="text-sm font-medium text-slate-700">
          Category
          <select
            value={question.category}
            onChange={(e) =>
              updateQuestion(question.id, {
                category: e.target.value as QuestionCategory,
              })
            }
            className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
          >
            {(Object.keys(QUESTION_CATEGORY_LABEL) as QuestionCategory[]).map((k) => (
              <option key={k} value={k}>
                {QUESTION_CATEGORY_LABEL[k]}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-medium text-slate-700">
          Importance
          <div className="mt-2 flex items-center gap-2">
            <select
              value={question.importance}
              onChange={(e) =>
                updateQuestion(question.id, {
                  importance: e.target.value as QuestionImportance,
                })
              }
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            >
              {(Object.keys(IMPORTANCE_LABEL) as QuestionImportance[]).map((k) => (
                <option key={k} value={k}>
                  {IMPORTANCE_LABEL[k]}
                </option>
              ))}
            </select>
            <ImportanceBadge value={question.importance} />
          </div>
        </label>
        <label className="text-sm font-medium text-slate-700">
          Status
          <div className="mt-2 flex items-center gap-2">
            <select
              value={question.status}
              onChange={(e) =>
                updateQuestion(question.id, {
                  status: e.target.value as QuestionStatus,
                })
              }
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            >
              {(Object.keys(QUESTION_STATUS_LABEL) as QuestionStatus[]).map((k) => (
                <option key={k} value={k}>
                  {QUESTION_STATUS_LABEL[k]}
                </option>
              ))}
            </select>
            <QuestionStatusBadge status={question.status} />
          </div>
        </label>
      </div>

      <label className="block text-sm font-medium text-slate-700">
        Linked project (optional)
        <select
          value={question.linkedProjectId ?? ""}
          onChange={(e) =>
            updateQuestion(question.id, {
              linkedProjectId: e.target.value ? e.target.value : null,
            })
          }
          className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
        >
          <option value="">None</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.title}
            </option>
          ))}
        </select>
      </label>

      <label className="block text-sm font-medium text-slate-700">
        <span className="flex flex-wrap items-center gap-2">
          Rough answer
          <span
            className={
              (question.roughAnswerOrigin ?? "user") === "ai"
                ? "rounded-full bg-violet-50 px-2 py-0.5 text-xs font-medium text-violet-900 ring-1 ring-violet-100"
                : "rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700 ring-1 ring-slate-200"
            }
          >
            {(question.roughAnswerOrigin ?? "user") === "ai" ? "AI-generated" : "Your edit"}
          </span>
        </span>
        <textarea
          value={question.roughAnswer}
          onChange={(e) =>
            updateQuestion(question.id, {
              roughAnswer: e.target.value,
              roughAnswerOrigin: "user",
            })
          }
          rows={4}
          className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
        />
      </label>

      <label className="block text-sm font-medium text-slate-700">
        <span className="flex flex-wrap items-center gap-2">
          Polished answer
          <span
            className={
              (question.polishedAnswerOrigin ?? "user") === "ai"
                ? "rounded-full bg-violet-50 px-2 py-0.5 text-xs font-medium text-violet-900 ring-1 ring-violet-100"
                : "rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700 ring-1 ring-slate-200"
            }
          >
            {(question.polishedAnswerOrigin ?? "user") === "ai" ? "AI-generated" : "Your edit"}
          </span>
        </span>
        <textarea
          value={question.polishedAnswer}
          onChange={(e) =>
            updateQuestion(question.id, {
              polishedAnswer: e.target.value,
              polishedAnswerOrigin: "user",
            })
          }
          rows={4}
          className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
        />
      </label>

      <label className="block text-sm font-medium text-slate-700">
        Notes
        <textarea
          value={question.notes}
          onChange={(e) => updateQuestion(question.id, { notes: e.target.value })}
          rows={2}
          className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
        />
      </label>

      {error ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-900">
          {error}
        </div>
      ) : null}

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className="rounded-xl bg-emerald-600 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
          disabled={!company || busy !== null || !question.roughAnswer.trim()}
          onClick={async () => {
            if (!company) return;
            const userPolished =
              (question.polishedAnswerOrigin ?? "user") === "user" &&
              question.polishedAnswer.trim().length > 0;
            if (
              userPolished &&
              !window.confirm(
                "Replace your polished answer with a new AI version based on your rough notes?",
              )
            ) {
              return;
            }
            setError(null);
            setBusy("polish");
            try {
              const res = await polishQuestionWithAi(companyId, question.id);
              if (!res.ok) setError(res.error);
            } finally {
              setBusy(null);
            }
          }}
        >
          {busy === "polish" ? "Working…" : "Polish with AI"}
        </button>
        <button
          type="button"
          className="rounded-xl bg-white px-3 py-2 text-sm font-semibold text-indigo-800 ring-1 ring-indigo-200 hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-50"
          disabled={!company || busy !== null}
          onClick={() => void handle("rewrite")}
        >
          {busy === "rewrite" ? "Working…" : "Rewrite to polished"}
        </button>
        <button
          type="button"
          className="rounded-xl bg-white px-3 py-2 text-sm font-semibold text-indigo-800 ring-1 ring-indigo-200 hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-50"
          disabled={!company || busy !== null}
          onClick={() => void handle("star")}
        >
          {busy === "star" ? "Working…" : "STAR answer"}
        </button>
        <button
          type="button"
          className="rounded-xl bg-white px-3 py-2 text-sm font-semibold text-indigo-800 ring-1 ring-indigo-200 hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-50"
          disabled={!company || busy !== null}
          onClick={() => void handle("shorten")}
        >
          {busy === "shorten" ? "Working…" : "Shorten"}
        </button>
        <button
          type="button"
          className="rounded-xl bg-indigo-600 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
          disabled={!company || busy !== null}
          onClick={() => void handle("confident")}
        >
          {busy === "confident" ? "Working…" : "More confident"}
        </button>
      </div>

      {!isAiConfigured ? (
        <p className="text-xs text-slate-600">
          OpenAI is not configured. These buttons use the{" "}
          <span className="font-medium">mock coach</span> until you add an API key in{" "}
          <span className="font-medium">Settings</span>.
        </p>
      ) : (
        <p className="text-xs text-slate-500">
          Using your saved OpenAI key from Settings. Answers stay grounded in your profile and
          imported projects.
        </p>
      )}
    </div>
  );
}
