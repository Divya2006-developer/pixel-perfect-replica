import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { runInSandbox } from "./code-runner.server";
import { outputsMatch, verdict, type Outcome, type Verdict } from "./judge";

const language = z.enum(["python", "java", "cpp"]);
const code = z.string().min(1).max(20_000);

export const runCode = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ language, code, input: z.string().max(5_000) }).parse(d))
  .handler(async ({ data }) => runInSandbox(data.language, data.code, data.input));

export interface CaseResult {
  sample: boolean;
  passed: boolean;
  outcome: Outcome;
  /** Input, expected output, actual output and error text are returned for sample tests only. */
  input: string | null;
  expected: string | null;
  actual: string | null;
  error: string | null;
}
export type SubmitResult =
  | { ok: false; message: string }
  | { ok: true; status: Verdict; passed: number; total: number; cases: CaseResult[]; compileError: string | null };

export const submitCode = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ problemId: z.string().uuid(), language, code }).parse(d))
  .handler(async ({ data, context }): Promise<SubmitResult> => {
    // Hidden tests are not readable by learners, so they are loaded with the server's own access
    // after the caller has been verified above. Their contents never leave the server.
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: tests, error } = await supabaseAdmin
      .from("coding_tests")
      .select("input,expected_output,is_sample,sort_order")
      .eq("problem_id", data.problemId)
      .order("sort_order")
      .limit(10);
    if (error) throw new Error("The tests for this problem could not be loaded.");
    if (!tests || tests.length === 0) return { ok: false, message: "This problem has no test cases yet." };

    const runs = await Promise.all(tests.map((t) => runInSandbox(data.language, data.code, t.input)));
    if (runs.some((r) => r.outcome === "unavailable")) {
      return { ok: false, message: "The code runner is busy or unreachable right now. Please try again in a minute." };
    }
    const cases: CaseResult[] = tests.map((t, i) => {
      const run = runs[i] ?? { outcome: "unavailable" as const, stdout: "", stderr: "" };
      const passed = run.outcome === "ok" && outputsMatch(t.expected_output, run.stdout);
      return {
        sample: t.is_sample,
        passed,
        outcome: run.outcome,
        input: t.is_sample ? t.input : null,
        expected: t.is_sample ? t.expected_output : null,
        actual: t.is_sample ? run.stdout : null,
        error: t.is_sample && run.stderr ? run.stderr : null,
      };
    });
    const status = verdict(cases);
    const passed = cases.filter((c) => c.passed).length;
    const saved = await context.supabase.from("code_submissions").insert({
      user_id: context.userId,
      problem_id: data.problemId,
      language: data.language,
      code: data.code,
      status,
      passed,
      total: cases.length,
    });
    if (saved.error) throw new Error("Your submission ran but could not be saved.");
    const compileError = status === "compile_error" ? (runs.find((r) => r.outcome === "compile_error")?.stderr ?? null) : null;
    return { ok: true, status, passed, total: cases.length, cases, compileError };
  });
