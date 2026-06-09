import type { Question } from "../types";
import { QuestionCard } from "./QuestionCard";
import { EmptyState } from "./EmptyState";

export function QuestionList({
  companyId,
  questions,
  onAdd,
}: {
  companyId: string;
  questions: Question[];
  onAdd: () => void;
}) {
  if (questions.length === 0) {
    return (
      <EmptyState
        title="No questions in this section yet"
        description="Add a question, or switch sections. Questions can link to a project for tighter storytelling."
        action={
          <button
            type="button"
            onClick={onAdd}
            className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
          >
            Add question
          </button>
        }
      />
    );
  }

  return (
    <div className="space-y-3">
      {questions.map((q) => (
        <QuestionCard key={q.id} companyId={companyId} question={q} />
      ))}
    </div>
  );
}
