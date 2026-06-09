import type { WorkspaceSectionId } from "../types";

export const WORKSPACE_SECTIONS: {
  id: WorkspaceSectionId;
  label: string;
  description: string;
}[] = [
  { id: "overview", label: "Overview", description: "Notes, JD, themes" },
  {
    id: "company_snapshot",
    label: "Company Snapshot",
    description: "Mission, culture, news",
  },
  {
    id: "role_snapshot",
    label: "Role Snapshot",
    description: "Responsibilities and signals",
  },
  { id: "my_story", label: "My Story", description: "Narrative positioning" },
  {
    id: "relevant_projects",
    label: "Relevant Projects",
    description: "Match real work to this role",
  },
  {
    id: "behavioral",
    label: "Behavioral",
    description: "Stories and collaboration",
  },
  {
    id: "technical",
    label: "Technical / Role",
    description: "Depth and tradeoffs",
  },
  {
    id: "company_specific",
    label: "Company-Specific",
    description: "Product and strategy angles",
  },
  {
    id: "ask_them",
    label: "Questions To Ask Them",
    description: "Your turn to interview",
  },
  {
    id: "weak_spots",
    label: "Weak Spots / Gaps",
    description: "Honest prep areas",
  },
  {
    id: "draft_answers",
    label: "Draft Answers",
    description: "Rough thoughts captured",
  },
  {
    id: "polished_answers",
    label: "Polished Answers",
    description: "Interview-ready phrasing",
  },
  {
    id: "practice",
    label: "Practice Mode",
    description: "Run-through checklist",
  },
];
