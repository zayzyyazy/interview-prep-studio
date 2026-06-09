import type { CompanyStatus, QuestionImportance, QuestionStatus } from "../types";
import {
  IMPORTANCE_LABEL,
  QUESTION_STATUS_LABEL,
  STATUS_LABEL,
} from "../context/AppStateContext";

const companyTone: Record<CompanyStatus, string> = {
  not_started: "bg-slate-100 text-slate-700 ring-slate-200",
  in_progress: "bg-indigo-50 text-indigo-800 ring-indigo-100",
  ready: "bg-emerald-50 text-emerald-800 ring-emerald-100",
  done: "bg-violet-50 text-violet-800 ring-violet-100",
};

const questionTone: Record<QuestionStatus, string> = {
  not_started: "bg-slate-100 text-slate-700 ring-slate-200",
  drafted: "bg-amber-50 text-amber-900 ring-amber-100",
  polished: "bg-emerald-50 text-emerald-800 ring-emerald-100",
};

const importanceTone: Record<QuestionImportance, string> = {
  low: "bg-slate-50 text-slate-600 ring-slate-200",
  medium: "bg-sky-50 text-sky-900 ring-sky-100",
  high: "bg-rose-50 text-rose-900 ring-rose-100",
};

export function CompanyStatusBadge({ status }: { status: CompanyStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${companyTone[status]}`}
    >
      {STATUS_LABEL[status]}
    </span>
  );
}

export function QuestionStatusBadge({ status }: { status: QuestionStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${questionTone[status]}`}
    >
      {QUESTION_STATUS_LABEL[status]}
    </span>
  );
}

export function ImportanceBadge({ value }: { value: QuestionImportance }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${importanceTone[value]}`}
    >
      {IMPORTANCE_LABEL[value]}
    </span>
  );
}
