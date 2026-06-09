import type { Question, QuestionCategory, WorkspaceSectionId } from "../types";

const sectionToCategories: Partial<
  Record<WorkspaceSectionId, QuestionCategory[]>
> = {
  behavioral: ["behavioral"],
  technical: ["technical", "project_based"],
  company_specific: ["company_specific", "why_company"],
  ask_them: ["questions_to_ask"],
  weak_spots: ["weak_spots"],
  draft_answers: [],
  polished_answers: [],
};

export function categoriesForSection(
  section: WorkspaceSectionId,
): QuestionCategory[] | null {
  const mapped = sectionToCategories[section];
  return mapped === undefined ? null : mapped;
}

export function filterQuestionsForSection(
  questions: Question[],
  section: WorkspaceSectionId,
): Question[] {
  if (section === "draft_answers") {
    return questions.filter(
      (q) => q.status === "drafted" || q.status === "not_started",
    );
  }
  if (section === "polished_answers") {
    return questions.filter((q) => q.status === "polished");
  }
  const cats = categoriesForSection(section);
  if (!cats || cats.length === 0) {
    return questions;
  }
  return questions.filter((q) => cats.includes(q.category));
}
