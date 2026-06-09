import type { QuestionCategory, QuestionImportance } from "../types";
import { parseJsonFromModelText } from "./jsonAi";

const CATEGORIES = new Set<QuestionCategory>([
  "about_me",
  "why_company",
  "why_role",
  "behavioral",
  "technical",
  "project_based",
  "questions_to_ask",
  "weak_spots",
  "company_specific",
]);

const IMPORTANCE = new Set<QuestionImportance>(["low", "medium", "high"]);

export interface GeneratedQuestionDraft {
  text: string;
  category: QuestionCategory;
  importance: QuestionImportance;
}

export function parseGeneratedQuestionsJson(text: string): GeneratedQuestionDraft[] {
  const parsed = parseJsonFromModelText(text) as unknown;
  if (!Array.isArray(parsed)) {
    throw new Error("Expected a JSON array of questions.");
  }
  const out: GeneratedQuestionDraft[] = [];
  for (const row of parsed) {
    if (!row || typeof row !== "object") continue;
    const r = row as Record<string, unknown>;
    const qText = typeof r.text === "string" ? r.text.trim() : "";
    if (!qText) continue;
    const cat = typeof r.category === "string" ? r.category : "company_specific";
    const category = CATEGORIES.has(cat as QuestionCategory)
      ? (cat as QuestionCategory)
      : "company_specific";
    const impRaw = typeof r.importance === "string" ? r.importance : "medium";
    const importance = IMPORTANCE.has(impRaw as QuestionImportance)
      ? (impRaw as QuestionImportance)
      : "medium";
    out.push({ text: qText, category, importance });
  }
  if (out.length === 0) {
    throw new Error("No valid questions found in AI output.");
  }
  return out;
}
