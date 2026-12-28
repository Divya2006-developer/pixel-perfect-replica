// Decides whether a program's output is correct and what the overall result of a submission is.
export type Language = "python" | "java" | "cpp";
export const LANGUAGES: { id: Language; label: string }[] = [
  { id: "python", label: "Python 3" },
  { id: "java", label: "Java" },
  { id: "cpp", label: "C++" },
];
export type Outcome = "ok" | "compile_error" | "runtime_error" | "timeout" | "unavailable";
export type Verdict = "accepted" | "wrong_answer" | "compile_error" | "runtime_error" | "timeout";

export interface RunResult {
  outcome: Outcome;
  stdout: string;
  stderr: string;
}

/** Line endings and trailing spaces or blank lines never decide a result. */
export function normalizeOutput(text: string): string {
  return text
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((line) => line.trimEnd())
    .join("\n")
    .trimEnd();
}

export function outputsMatch(expected: string, actual: string): boolean {
  return normalizeOutput(expected) === normalizeOutput(actual);
}

/** Accepted only when every test passes; otherwise the most fundamental failure wins. */
export function verdict(cases: { outcome: Outcome; passed: boolean }[]): Verdict {
  if (cases.some((c) => c.outcome === "compile_error")) return "compile_error";
  if (cases.length > 0 && cases.every((c) => c.passed)) return "accepted";
  if (cases.some((c) => c.outcome === "timeout")) return "timeout";
  if (cases.some((c) => c.outcome === "runtime_error")) return "runtime_error";
  return "wrong_answer";
}

export const VERDICT_LABEL: Record<string, string> = {
  accepted: "Accepted",
  wrong_answer: "Wrong answer",
  compile_error: "Compilation error",
  runtime_error: "Runtime error",
  timeout: "Time limit exceeded",
};
