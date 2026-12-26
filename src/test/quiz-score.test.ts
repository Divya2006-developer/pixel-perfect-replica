import { describe, expect, it } from "vitest";
import { averageScore } from "@/lib/quiz-report";
import { addDays } from "@/lib/hub";

const attempts = [
  { quiz_date: "2026-12-26", total: 10, correct: 8 },
  { quiz_date: "2026-12-22", total: 20, correct: 12 },
  { quiz_date: "2026-12-15", total: 10, correct: 4 },
];

describe("quiz score averages", () => {
  it("averages the scores of quizzes inside the date range only", () => {
    expect(averageScore(attempts, "2026-12-20", "2026-12-26")).toBe(70);
    expect(averageScore(attempts, "2026-12-13", "2026-12-19")).toBe(40);
  });
  it("returns null when no quiz was taken in the range", () => {
    expect(averageScore(attempts, "2026-11-01", "2026-11-30")).toBeNull();
  });
  it("steps across month boundaries when moving by days", () => {
    expect(addDays("2026-12-26", -6)).toBe("2026-12-20");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  });
});
