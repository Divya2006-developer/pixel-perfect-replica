import {
  BookOpen,
  BrainCircuit,
  Calculator,
  Code2,
  Cpu,
  FolderGit2,
  Users,
  type LucideIcon,
} from "lucide-react";

export type Difficulty = "easy" | "medium" | "hard";
export const DIFFICULTIES: Difficulty[] = ["easy", "medium", "hard"];

const ICONS: Record<string, LucideIcon> = {
  Calculator,
  Cpu,
  BrainCircuit,
  Code2,
  Users,
  FolderGit2,
  BookOpen,
};

export function moduleIcon(name: string | null | undefined): LucideIcon {
  return (name ? ICONS[name] : undefined) ?? BookOpen;
}

/** Today's date (YYYY-MM-DD) in the device's own timezone. */
export function localDay(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function deviceTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Kolkata";
  } catch {
    return "Asia/Kolkata";
  }
}

export function formatDuration(totalSeconds: number): string {
  const s = Math.max(0, Math.round(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m`;
  return `${s}s`;
}

export function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(s / 60);
  return `${String(m).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

export function percent(part: number, whole: number): number {
  return whole > 0 ? Math.round((part / whole) * 100) : 0;
}

export function titleCase(value: string): string {
  return value.replace(/[-_]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export const QUIZ_TRACKS = [
  { id: "aptitude", title: "Aptitude", blurb: "Quantitative, verbal and logical reasoning" },
  { id: "technical", title: "Technical", blurb: "OOPs, DBMS, SQL, DSA and networks" },
  { id: "ai", title: "Artificial Intelligence", blurb: "ML, deep learning, LLMs and RAG" },
] as const;
export type QuizTrack = (typeof QUIZ_TRACKS)[number]["id"];

export const CONCEPT_KIND_LABELS: Record<string, string> = {
  formulas: "Formula sheet",
  remember: "Important concepts to remember",
  definition: "Definition",
  explanation: "Concept explanation",
  beginner: "In simple words",
  technical: "Technical explanation",
  how: "How it works",
  example: "Example",
  diagram: "Diagram",
  applications: "Real-world applications",
  proscons: "Advantages and limitations",
  compare: "Comparison",
  shortcuts: "Shortcuts and tricks",
  mistakes: "Common mistakes and tips",
  why: "Why the interviewer asks this",
  expects: "What the interviewer expects",
  sample: "Sample answer for a fresher",
  personalize: "How to personalise it",
  followups: "Follow-up questions",
  steps: "Steps",
};

export function conceptLabel(kind: string): string {
  return CONCEPT_KIND_LABELS[kind] ?? titleCase(kind);
}

/** The day `n` days after (or before, when negative) a YYYY-MM-DD day. */
export function addDays(day: string, n: number): string {
  const date = new Date(`${day}T00:00:00`);
  date.setDate(date.getDate() + n);
  return localDay(date);
}
