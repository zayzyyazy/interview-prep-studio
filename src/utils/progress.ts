import type { AppData, CompanyStatus, Question, QuestionStatus } from "../types";

function questionWeight(status: QuestionStatus): number {
  switch (status) {
    case "polished":
      return 1;
    case "drafted":
      return 0.55;
    default:
      return 0.12;
  }
}

export function computePrepProgress(
  questions: Question[],
  companyStatus: CompanyStatus,
): number {
  if (questions.length === 0) {
    switch (companyStatus) {
      case "done":
        return 100;
      case "ready":
        return 85;
      case "in_progress":
        return 35;
      default:
        return 8;
    }
  }

  const total = questions.reduce((sum, q) => sum + questionWeight(q.status), 0);
  const max = questions.length;
  return Math.min(100, Math.round((total / max) * 100));
}

export function applyProgressToApp(data: AppData): AppData {
  const companies = data.companies.map((c) => ({
    ...c,
    progress: computePrepProgress(
      data.questions.filter((q) => q.companyPrepId === c.id),
      c.status,
    ),
  }));
  return { ...data, companies };
}
