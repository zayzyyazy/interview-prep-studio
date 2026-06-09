import type {
  AppData,
  CompanyPrep,
  ProjectRecommendation,
  Question,
} from "../types";
import { computePrepProgress } from "../utils/progress";

export const PROJECT_IDS = {
  hosExplainer: "proj_hos_explainer",
  interviewStudio: "proj_interview_prep",
  voltDashboard: "proj_volt_dashboard",
} as const;

const now = new Date().toISOString();

const companiesBase: Omit<CompanyPrep, "progress">[] = [
  {
    id: "co_stripe",
    companyName: "Stripe",
    roleTitle: "Software Engineer, Payments",
    jobDescription:
      "Build reliable payment APIs and internal tooling. Collaborate across product and infra. Strong communication and ownership expected.",
    companyNotes:
      "Focus on reliability narratives and customer trust. Mention API design discipline.",
    interviewDate: "2026-05-18",
    status: "in_progress",
    importance: "high",
    createdAt: now,
    updatedAt: now,
    aiSummaryPlaceholder:
      "Mock AI summary: emphasize scale, correctness, and long-term API evolution.",
    likelyInterviewThemes: [
      "Reliability",
      "API design",
      "Incident learning",
      "Customer empathy",
    ],
    myStoryDraft:
      "I enjoy turning ambiguous product needs into stable systems. I want to grow on high-scale payments problems.",
    companySnapshotNotes:
      "Global payments platform; strong engineering blog; values craft and inclusion.",
    roleSnapshotNotes:
      "Team ships core primitives; expects depth on failure modes and observability.",
    practiceNotes: "Record two STAR stories with metrics. Timebox answers to 90s.",
  },
  {
    id: "co_vercel",
    companyName: "Vercel",
    roleTitle: "Frontend Engineer",
    jobDescription:
      "Improve developer experience for the web platform. Work on performance, DX, and design systems across Next.js ecosystem.",
    companyNotes:
      "Bring concrete UI performance wins. Tie projects to DX and iteration speed.",
    interviewDate: "2026-05-22",
    status: "not_started",
    importance: "medium",
    createdAt: now,
    updatedAt: now,
    aiSummaryPlaceholder:
      "Mock AI summary: highlight iteration speed, performance culture, and OSS mindset.",
    likelyInterviewThemes: [
      "Performance",
      "Design systems",
      "DX",
      "Open source collaboration",
    ],
    myStoryDraft:
      "I like polishing interfaces until they feel effortless. I learn best by shipping small, measurable improvements.",
    companySnapshotNotes:
      "Frontend cloud; strong community; fast release cadence; product-led engineering.",
    roleSnapshotNotes:
      "Expect familiarity with modern React patterns, bundling, and edge rendering tradeoffs.",
    practiceNotes: "Prepare one deep-dive on a bundle-size or latency win.",
  },
  {
    id: "co_aurora",
    companyName: "Aurora Labs",
    roleTitle: "Full Stack Engineer",
    jobDescription:
      "Ship features across dashboard, APIs, and integrations for SMB customers. Own slices end-to-end with a small team.",
    companyNotes:
      "Startup pace; show breadth and pragmatism. Connect Explainer + dashboard work.",
    interviewDate: null,
    status: "ready",
    importance: "high",
    createdAt: now,
    updatedAt: now,
    aiSummaryPlaceholder:
      "Mock AI summary: emphasize breadth, customer discovery, and pragmatic delivery.",
    likelyInterviewThemes: [
      "Ownership",
      "Speed vs quality",
      "Integrations",
      "Communication",
    ],
    myStoryDraft:
      "I thrive when I can talk to users, prototype quickly, and harden the happy path.",
    companySnapshotNotes:
      "Series A B2B SaaS; tight feedback loops; values written communication.",
    roleSnapshotNotes:
      "Looking for engineers who can navigate ambiguity and document decisions.",
    practiceNotes: "List 3 clarifying questions to ask them about roadmap risk.",
  },
];

function seedQuestions(): Question[] {
  const rows: Question[] = [];

  const stripeQs: Omit<Question, "id" | "companyPrepId">[] = [
    {
      text: "Tell me about yourself and what draws you to payments.",
      category: "about_me",
      importance: "high",
      status: "polished",
      linkedProjectId: PROJECT_IDS.voltDashboard,
      roughAnswer: "I like systems that have to be right...",
      polishedAnswer:
        "I gravitate toward products where correctness matters. At Aurora Labs I owned billing-adjacent flows and learned how small mistakes erode trust. I want to deepen that craft on a global scale.",
      notes: "Open with motivation, then one concrete example.",
    },
    {
      text: "Describe a time you improved reliability or prevented an incident.",
      category: "behavioral",
      importance: "high",
      status: "drafted",
      linkedProjectId: PROJECT_IDS.voltDashboard,
      roughAnswer: "We had flaky webhooks...",
      polishedAnswer: "",
      notes: "Use STAR; quantify downtime avoided if possible.",
    },
    {
      text: "How would you design an idempotent payments API?",
      category: "technical",
      importance: "high",
      status: "not_started",
      linkedProjectId: PROJECT_IDS.hosExplainer,
      roughAnswer: "",
      polishedAnswer: "",
      notes: "Sketch keys, retries, dedupe windows.",
    },
    {
      text: "Why Stripe specifically?",
      category: "why_company",
      importance: "medium",
      status: "drafted",
      linkedProjectId: null,
      roughAnswer: "Culture + impact...",
      polishedAnswer: "",
      notes: "Tie to documented values and a product you admire.",
    },
    {
      text: "What questions do you have for us?",
      category: "questions_to_ask",
      importance: "medium",
      status: "not_started",
      linkedProjectId: null,
      roughAnswer: "",
      polishedAnswer: "",
      notes: "Prepare 5; pick 2 based on interviewer.",
    },
  ];

  const vercelQs: Omit<Question, "id" | "companyPrepId">[] = [
    {
      text: "Walk me through a performance optimization you shipped.",
      category: "technical",
      importance: "high",
      status: "not_started",
      linkedProjectId: PROJECT_IDS.voltDashboard,
      roughAnswer: "",
      polishedAnswer: "",
      notes: "Before/after metrics; tooling used.",
    },
    {
      text: "Tell me about a component library or design system contribution.",
      category: "project_based",
      importance: "medium",
      status: "not_started",
      linkedProjectId: PROJECT_IDS.voltDashboard,
      roughAnswer: "",
      polishedAnswer: "",
      notes: "Tokens, a11y, or docs count.",
    },
    {
      text: "Why Vercel?",
      category: "why_company",
      importance: "medium",
      status: "not_started",
      linkedProjectId: null,
      roughAnswer: "",
      polishedAnswer: "",
      notes: "DX + community; avoid generic praise.",
    },
    {
      text: "Describe collaborating with designers or PMs under deadline.",
      category: "behavioral",
      importance: "medium",
      status: "not_started",
      linkedProjectId: PROJECT_IDS.interviewStudio,
      roughAnswer: "",
      polishedAnswer: "",
      notes: "Show tradeoff communication.",
    },
    {
      text: "What is a weak spot you are working on?",
      category: "weak_spots",
      importance: "low",
      status: "not_started",
      linkedProjectId: null,
      roughAnswer: "",
      polishedAnswer: "",
      notes: "Honest + mitigation plan.",
    },
  ];

  const auroraQs: Omit<Question, "id" | "companyPrepId">[] = [
    {
      text: "Tell me about a project you owned end-to-end.",
      category: "project_based",
      importance: "high",
      status: "polished",
      linkedProjectId: PROJECT_IDS.hosExplainer,
      roughAnswer: "Built HOS...",
      polishedAnswer:
        "I built HOS Project Explainer, a local-first app where I upload repos and generate structured snapshots—goals, features, challenges, outcomes. It taught me to design AI-assisted workflows that stay transparent and editable.",
      notes: "Bridge to how you'd work at Aurora.",
    },
    {
      text: "How do you prioritize when everything feels urgent?",
      category: "behavioral",
      importance: "high",
      status: "polished",
      linkedProjectId: PROJECT_IDS.voltDashboard,
      roughAnswer: "",
      polishedAnswer:
        "I start with customer-visible risk and deadline certainty. I write a one-page priority list, share it, and revisit daily. On Volt Dashboard I cut scope twice to protect the launch date while preserving trust-heavy flows.",
      notes: "Show artifact habit (list, doc, ticket).",
    },
    {
      text: "What would you improve in our onboarding flow (hypothetical)?",
      category: "company_specific",
      importance: "medium",
      status: "drafted",
      linkedProjectId: PROJECT_IDS.interviewStudio,
      roughAnswer: "Clarify activation metric...",
      polishedAnswer: "",
      notes: "Ask clarifying questions first in live interview.",
    },
    {
      text: "Explain a technical challenge from a recent project.",
      category: "technical",
      importance: "high",
      status: "polished",
      linkedProjectId: PROJECT_IDS.hosExplainer,
      roughAnswer: "",
      polishedAnswer:
        "The hardest part was structuring messy uploads into consistent snapshots without losing nuance. I iterated on a schema, added validation, and kept the human edit path first so the LLM augmented rather than replaced my judgment.",
      notes: "Connect schema thinking to Aurora integrations.",
    },
    {
      text: "What questions do you have for the founding team?",
      category: "questions_to_ask",
      importance: "medium",
      status: "drafted",
      linkedProjectId: null,
      roughAnswer: "Roadmap, ICP, tech debt budget...",
      polishedAnswer: "",
      notes: "Pick questions that show business curiosity.",
    },
  ];

  let i = 0;
  for (const q of stripeQs) {
    rows.push({ ...q, id: `q_seed_${i++}`, companyPrepId: "co_stripe" });
  }
  for (const q of vercelQs) {
    rows.push({ ...q, id: `q_seed_${i++}`, companyPrepId: "co_vercel" });
  }
  for (const q of auroraQs) {
    rows.push({ ...q, id: `q_seed_${i++}`, companyPrepId: "co_aurora" });
  }
  return rows;
}

function seedRecommendations(): ProjectRecommendation[] {
  return [
    {
      id: "rec_stripe_1",
      companyPrepId: "co_stripe",
      projectId: PROJECT_IDS.voltDashboard,
      relevanceScore: 92,
      reason:
        "Volt Dashboard includes webhook handling and reliability-minded UI states that map to payments-adjacent thinking.",
      talkingPoints: [
        "Idempotency mindset in UI feedback",
        "Operational clarity for finance users",
        "Incremental rollout of risky changes",
      ],
      supportedQuestions: [
        "Reliability story",
        "Customer trust narrative",
        "Technical depth on async flows",
      ],
      emphasize: "Webhook retries, user-visible recovery paths, and metrics you tracked.",
      starOutline:
        "Situation: flaky partner webhooks. Task: reduce support tickets. Action: retries + dead-letter surfacing. Result: fewer escalations (estimate if needed).",
      technicalHighlights: [
        "Retry strategy",
        "State machine for payment steps",
        "Logging for support",
      ],
      outcomeHighlights: [
        "Clearer operator workflows",
        "Faster diagnosis time",
      ],
    },
    {
      id: "rec_stripe_2",
      companyPrepId: "co_stripe",
      projectId: PROJECT_IDS.hosExplainer,
      relevanceScore: 78,
      reason:
        "Explainer demonstrates careful API boundaries between local data and model calls—useful when discussing safe evolution of public APIs.",
      talkingPoints: [
        "Schema discipline",
        "Versioning of snapshots",
        "Guardrails around automation",
      ],
      supportedQuestions: [
        "Design exercise: structured payloads",
        "How you learn complex domains quickly",
      ],
      emphasize: "How you structure messy inputs into stable contracts.",
      starOutline:
        "Use the snapshot schema iteration story; highlight collaboration with future you (documentation).",
      technicalHighlights: ["JSON schema", "Validation", "Human-in-the-loop"],
      outcomeHighlights: [
        "Reusable explanations",
        "Faster prep for interviews",
      ],
    },
    {
      id: "rec_vercel_1",
      companyPrepId: "co_vercel",
      projectId: PROJECT_IDS.voltDashboard,
      relevanceScore: 88,
      reason:
        "Dashboard work is inherently performance- and UX-sensitive; good fit for frontend platform thinking.",
      talkingPoints: [
        "Bundle awareness",
        "Component reuse",
        "Perceived latency improvements",
      ],
      supportedQuestions: [
        "Performance optimization story",
        "UI polish under constraints",
      ],
      emphasize: "Concrete UI metrics or perceived speed wins.",
      starOutline: "Pick one chart or table optimization narrative.",
      technicalHighlights: ["Memoization", "Lazy loading", "Network waterfalls"],
      outcomeHighlights: ["Snappier workflows for daily users"],
    },
    {
      id: "rec_vercel_2",
      companyPrepId: "co_vercel",
      projectId: PROJECT_IDS.interviewStudio,
      relevanceScore: 74,
      reason:
        "This app is a product-minded frontend surface: navigation, cards, and calm UX map to Vercel's craft expectations.",
      talkingPoints: [
        "Information architecture",
        "Progressive disclosure",
        "Design system thinking without a formal DS yet",
      ],
      supportedQuestions: [
        "How you structure complex workspaces",
        "Shipping iteratively",
      ],
      emphasize: "Layout, hierarchy, and reducing cognitive load.",
      starOutline: "Describe a UX problem you simplified over multiple iterations.",
      technicalHighlights: ["State management", "Component boundaries"],
      outcomeHighlights: ["Beginner-friendly workflows"],
    },
    {
      id: "rec_aurora_1",
      companyPrepId: "co_aurora",
      projectId: PROJECT_IDS.hosExplainer,
      relevanceScore: 95,
      reason:
        "End-to-end product with AI assist, local-first storage, and clear user value—closest match to Aurora's pragmatic full-stack scope.",
      talkingPoints: [
        "Upload to insight loop",
        "Local-first persistence abstraction",
        "Iterating prompts safely",
      ],
      supportedQuestions: [
        "Ownership story",
        "Integrating LLMs responsibly",
        "How you validate output quality",
      ],
      emphasize: "How you shipped a vertical slice with limited time.",
      starOutline: "Use the snapshot quality iteration as your anchor STAR.",
      technicalHighlights: ["JSON import/export", "Service layer separation"],
      outcomeHighlights: [
        "Reusable portfolio narratives",
        "Better interview storytelling",
      ],
    },
    {
      id: "rec_aurora_2",
      companyPrepId: "co_aurora",
      projectId: PROJECT_IDS.voltDashboard,
      relevanceScore: 86,
      reason:
        "Shows breadth across UI, data visualization, and pragmatic delivery for SMB-style users.",
      talkingPoints: [
        "Feature slicing",
        "Working with ambiguous requirements",
        "Shipping with tests where it matters",
      ],
      supportedQuestions: [
        "Full stack ownership",
        "Prioritization",
        "Customer empathy",
      ],
      emphasize: "Breadth without chaos: how you kept the core stable.",
      starOutline: "Dashboard delivery under time pressure.",
      technicalHighlights: ["API integration", "Form-heavy flows"],
      outcomeHighlights: ["Adoption-friendly UX"],
    },
  ];
}

export function buildSeedProjectSnapshots() {
  return [
    {
      id: PROJECT_IDS.hosExplainer,
      title: "HOS Project Explainer",
      shortDescription:
        "A local app where I upload my projects, generate LLM snapshots, and save descriptions, goals, features, challenges, and outcomes.",
      goals: [
        "Organize my projects in one place",
        "Create reusable explanations for interviews and READMEs",
        "Keep human edits first, AI second",
      ],
      features: [
        "Project upload",
        "LLM snapshot generation",
        "Snapshot saving and export",
        "Structured sections: goals, features, challenges, outcomes",
      ],
      techStack: ["TypeScript", "React", "Local storage", "LLM API"],
      challenges: [
        "Structuring messy project data into consistent JSON",
        "Designing prompts that stay helpful without hallucinating details",
        "Balancing automation with editable truth",
      ],
      outcomes: [
        "Reusable project descriptions",
        "Faster interview preparation",
        "Clearer storytelling about my work",
      ],
      lessons: [
        "How to design AI-assisted workflows with guardrails",
        "Why schemas matter when models are involved",
      ],
      tags: ["AI", "local app", "portfolio", "productivity", "interviews"],
    },
    {
      id: PROJECT_IDS.interviewStudio,
      title: "Interview Prep Studio",
      shortDescription:
        "A calm desktop workspace that connects real project snapshots to company-specific interview prep.",
      goals: [
        "Centralize prep per company",
        "Link real projects to each role",
        "Track progress from rough notes to polished answers",
      ],
      features: [
        "Company prep cards",
        "Workspace sections for questions and answers",
        "Project recommendations",
        "Local-first persistence with import path for Explainer JSON",
      ],
      techStack: ["Tauri", "React", "TypeScript", "Tailwind CSS"],
      challenges: [
        "Keeping UI approachable while information is dense",
        "Designing services so real LLM keys can drop in later",
      ],
      outcomes: [
        "A serious prep tool that respects real background",
        "Clear separation between UI and AI services",
      ],
      lessons: [
        "Product value comes from mapping experience to context, not generic prompts",
      ],
      tags: ["desktop", "productivity", "career", "local-first"],
    },
    {
      id: PROJECT_IDS.voltDashboard,
      title: "Volt Dashboard",
      shortDescription:
        "An SMB analytics dashboard for monitoring energy usage spikes, alerts, and weekly savings.",
      goals: [
        "Make anomalies obvious without overwhelming operators",
        "Ship a credible MVP fast for a demo cohort",
      ],
      features: [
        "Alert timeline",
        "Weekly digest emails (mock)",
        "CSV export",
        "Role-based views",
      ],
      techStack: ["React", "REST API", "Charting library", "Vitest"],
      challenges: [
        "Designing charts that stay readable on small laptops",
        "Handling flaky partner webhooks during demos",
      ],
      outcomes: [
        "Reduced time-to-triage for weekly reviews",
        "Clearer story for stakeholder demos",
      ],
      lessons: [
        "Operational UX is part of the feature, not polish at the end",
      ],
      tags: ["dashboard", "B2B", "data", "frontend"],
    },
  ];
}

export function buildSeedData(): AppData {
  const questions = seedQuestions();
  const companies: CompanyPrep[] = companiesBase.map((c) => ({
    ...c,
    progress: computePrepProgress(
      questions.filter((q) => q.companyPrepId === c.id),
      c.status,
    ),
  }));

  return {
    version: 1,
    companies,
    questions,
    projectSnapshots: buildSeedProjectSnapshots(),
    recommendations: seedRecommendations(),
  };
}
