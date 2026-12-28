// Runs learner code in Wandbox, an external sandbox. Code is never executed on this server.
import type { Language, RunResult } from "./judge";

const COMPILERS: Record<Language, string> = {
  python: "cpython-3.12.16",
  java: "openjdk-jdk-21+35",
  cpp: "gcc-13.2.0",
};
const LIMIT_MS = 50_000;
const MAX_OUTPUT = 20_000;

export async function runInSandbox(language: Language, code: string, stdin: string): Promise<RunResult> {
  // The sandbox saves Java as prog.java, where a public class would have to match the file name.
  const source = language === "java" ? code.replace(/\bpublic\s+(?=(?:final\s+|abstract\s+)?class\b)/g, "") : code;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), LIMIT_MS);
  try {
    const response = await fetch("https://wandbox.org/api/compile.json", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ compiler: COMPILERS[language], code: source, stdin }),
      signal: controller.signal,
    });
    if (!response.ok) {
      console.error("Code sandbox answered", response.status);
      return { outcome: "unavailable", stdout: "", stderr: "" };
    }
    const body = (await response.json()) as Record<string, unknown>;
    const text = (key: string): string => {
      const value = body[key];
      return typeof value === "string" ? value.slice(0, MAX_OUTPUT) : "";
    };
    const stdout = text("program_output");
    const programError = text("program_error");
    const compileError = text("compiler_error");
    if (text("signal") !== "") return { outcome: "timeout", stdout, stderr: programError };
    if (text("status") === "0") return { outcome: "ok", stdout, stderr: programError };
    if (compileError !== "" && stdout === "" && programError === "") {
      return { outcome: "compile_error", stdout: "", stderr: compileError };
    }
    return { outcome: "runtime_error", stdout, stderr: programError || compileError };
  } catch (error) {
    if (controller.signal.aborted) return { outcome: "timeout", stdout: "", stderr: "" };
    console.error("Code sandbox request failed", error);
    return { outcome: "unavailable", stdout: "", stderr: "" };
  } finally {
    clearTimeout(timer);
  }
}
