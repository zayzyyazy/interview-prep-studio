import type { Question, QuestionStatus } from "../types";

export interface GeneratedAnswerDraftRow {
  questionId: string;
  roughDraft: string;
  polishedAnswer: string;
  speakingTips: string[];
}

export function mergeSpeakingTipsIntoNotes(existingNotes: string, tips: string[]): string {
  if (tips.length === 0) return existingNotes;
  const block = `Speaking tips:\n${tips.map((t) => `• ${t}`).join("\n")}`;
  const trimmed = existingNotes.trim();
  return trimmed ? `${trimmed}\n\n${block}` : block;
}

/** Applies one AI batch row to a question (origins + status + optional notes tips). */
export function applyGeneratedAnswerRow(q: Question, row: GeneratedAnswerDraftRow): Question {
  const hasRough = row.roughDraft.trim().length > 0;
  const hasPolished = row.polishedAnswer.trim().length > 0;
  const status: QuestionStatus =
    hasRough && hasPolished ? "polished" : hasRough ? "drafted" : "not_started";

  return {
    ...q,
    roughAnswer: row.roughDraft,
    roughAnswerOrigin: hasRough ? "ai" : (q.roughAnswerOrigin ?? "user"),
    polishedAnswer: row.polishedAnswer,
    polishedAnswerOrigin: hasPolished ? "ai" : (q.polishedAnswerOrigin ?? "user"),
    notes:
      row.speakingTips.length > 0 ? mergeSpeakingTipsIntoNotes(q.notes, row.speakingTips) : q.notes,
    status,
  };
}
