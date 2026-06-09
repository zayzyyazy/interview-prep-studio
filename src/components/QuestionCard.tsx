import { useState } from "react";
import type { Question } from "../types";
import { QUESTION_CATEGORY_LABEL, useAppState } from "../context/AppStateContext";
import { ImportanceBadge, QuestionStatusBadge } from "./StatusBadge";
import { AnswerEditor } from "./AnswerEditor";

export function QuestionCard({
  companyId,
  question,
}: {
  companyId: string;
  question: Question;
}) {
  const { deleteQuestion, regenerateQuestionDraft } = useAppState();
  const [open, setOpen] = useState(false);
  const [draftBusy, setDraftBusy] = useState(false);

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
              {QUESTION_CATEGORY_LABEL[question.category]}
            </span>
            <ImportanceBadge value={question.importance} />
            <QuestionStatusBadge status={question.status} />
          </div>
          <h4 className="mt-2 text-sm font-semibold text-slate-900">{question.text}</h4>
          <p className="mt-1 flex flex-wrap gap-2 text-xs text-slate-500">
            {question.roughAnswer.trim() ? (
              <span>
                Rough: {(question.roughAnswerOrigin ?? "user") === "ai" ? "AI" : "Yours"}
              </span>
            ) : null}
            {question.polishedAnswer.trim() ? (
              <span>
                Polished: {(question.polishedAnswerOrigin ?? "user") === "ai" ? "AI" : "Yours"}
              </span>
            ) : null}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={draftBusy}
            onClick={async () => {
              const userRough = Boolean(
                (question.roughAnswerOrigin ?? "user") === "user" && question.roughAnswer.trim(),
              );
              if (userRough) {
                const ok = window.confirm(
                  "Replace the rough answer with a new AI draft grounded in your profile?",
                );
                if (!ok) return;
              }
              setDraftBusy(true);
              try {
                const res = await regenerateQuestionDraft(companyId, question.id);
                if (!res.ok) window.alert(res.error);
              } finally {
                setDraftBusy(false);
              }
            }}
            className="rounded-xl bg-white px-3 py-2 text-xs font-semibold text-emerald-900 ring-1 ring-emerald-200 hover:bg-emerald-50 disabled:opacity-50"
          >
            {draftBusy ? "…" : "Regenerate draft"}
          </button>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="rounded-xl bg-indigo-600 px-3 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700"
          >
            {open ? "Hide editor" : "Edit answer"}
          </button>
          <button
            type="button"
            onClick={() => {
              if (window.confirm("Delete this question?")) deleteQuestion(question.id);
            }}
            className="rounded-xl px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100"
          >
            Delete
          </button>
        </div>
      </div>
      {open ? (
        <div className="mt-4">
          <AnswerEditor companyId={companyId} question={question} />
        </div>
      ) : null}
    </article>
  );
}
