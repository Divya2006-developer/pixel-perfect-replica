import { describe, expect, it } from "vitest";
import { outputsMatch, verdict } from "@/lib/judge";

describe("coding judge", () => {
  it("ignores trailing spaces, blank lines and Windows line endings", () => {
    expect(outputsMatch("1 2 3\n", "1 2 3  \r\n\n")).toBe(true);
  });
  it("rejects different output", () => {
    expect(outputsMatch("YES", "yes")).toBe(false);
    expect(outputsMatch("1\n2", "1 2")).toBe(false);
  });
  it("accepts only when every test passes", () => {
    expect(verdict([{ outcome: "ok", passed: true }, { outcome: "ok", passed: true }])).toBe("accepted");
    expect(verdict([{ outcome: "ok", passed: true }, { outcome: "ok", passed: false }])).toBe("wrong_answer");
    expect(verdict([])).toBe("wrong_answer");
  });
  it("reports compilation, time limit and runtime failures", () => {
    expect(verdict([{ outcome: "compile_error", passed: false }])).toBe("compile_error");
    expect(verdict([{ outcome: "ok", passed: true }, { outcome: "timeout", passed: false }])).toBe("timeout");
    expect(verdict([{ outcome: "runtime_error", passed: false }, { outcome: "ok", passed: false }])).toBe("runtime_error");
  });
});
