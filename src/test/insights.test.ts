import { describe, expect, it } from "vitest";
import { computeInsights, computeStreak, type InsightStat, type InsightTopic } from "@/lib/insights";
import { buildQuizReport, type ReportQuestion } from "@/lib/quiz-report";

const topic = (id: string): InsightTopic => ({
  id,
  slug: id,
  title: id,
  module_slug: "aptitude",
  module_title: "Aptitude",
  category_title: "Quant",
  question_count: 50,
});
const stat = (topic_id: string, attempted: number, correct: number, extra: Partial<InsightStat> = {}): InsightStat => ({
  topic_id,
  attempted,
  correct,
  last7_attempted: 0,
  last7_correct: 0,
  prev7_attempted: 0,
  prev7_correct: 0,
  last_attempt_at: "2026-12-24T10:00:00Z",
  ...extra,
});
const now = new Date("2026-12-25T10:00:00Z");

describe("study insights", () => {
  it("marks a topic weak only below 60% accuracy with at least 5 answers", () => {
    const result = computeInsights(
      [topic("a"), topic("b"), topic("c")],
      [],
      [stat("a", 10, 5), stat("b", 4, 0), stat("c", 10, 6)],
      now,
    );
    expect(result.weak.map((w) => w.topic.id)).toEqual(["a"]);
  });

  it("marks a topic strong from 80% accuracy", () => {
    const result = computeInsights([topic("a"), topic("b")], [], [stat("a", 10, 8), stat("b", 10, 7)], now);
    expect(result.strong.map((w) => w.topic.id)).toEqual(["a"]);
  });

  it("reports improvement when this week's accuracy is 10+ points above last week's", () => {
    const result = computeInsights(
      [topic("a"), topic("b")],
      [],
      [
        stat("a", 10, 6, { last7_attempted: 5, last7_correct: 4, prev7_attempted: 5, prev7_correct: 2 }),
        stat("b", 10, 6, { last7_attempted: 5, last7_correct: 3, prev7_attempted: 5, prev7_correct: 3 }),
      ],
      now,
    );
    expect(result.improving.map((w) => w.topic.id)).toEqual(["a"]);
  });

  it("asks for revision of topics untouched for 14 days and lists untouched topics as not studied", () => {
    const result = computeInsights(
      [topic("old"), topic("fresh"), topic("never")],
      [
        { topic_id: "old", completed: true, last_studied_at: "2026-12-01T10:00:00Z" },
        { topic_id: "fresh", completed: true, last_studied_at: "2026-12-24T10:00:00Z" },
      ],
      [],
      now,
    );
    expect(result.revision.map((w) => w.topic.id)).toEqual(["old"]);
    expect(result.notStudied.map((w) => w.topic.id)).toEqual(["never"]);
  });

  it("puts the weakest topic first in the daily priorities", () => {
    const result = computeInsights(
      [topic("never"), topic("weak"), topic("weaker")],
      [],
      [stat("weak", 10, 5), stat("weaker", 10, 2)],
      now,
    );
    expect(result.priorities.map((w) => w.topic.id)).toEqual(["weaker", "weak", "never"]);
  });
});

describe("study streak", () => {
  it("counts consecutive days ending today", () => {
    expect(computeStreak(["2026-12-23", "2026-12-24", "2026-12-25"], "2026-12-25")).toBe(3);
  });
  it("keeps the streak alive when today has no activity yet", () => {
    expect(computeStreak(["2026-12-23", "2026-12-24"], "2026-12-25")).toBe(2);
  });
  it("resets after a missed day", () => {
    expect(computeStreak(["2026-12-21", "2026-12-22"], "2026-12-25")).toBe(0);
  });
});

describe("quiz report", () => {
  const q = (id: string, topicId: string): ReportQuestion => ({
    id,
    correct_index: 1,
    topic_id: topicId,
    topic_title: topicId,
    topic_slug: topicId,
    category_title: "Quant",
  });
  const questions = [q("1", "t1"), q("2", "t1"), q("3", "t2"), q("4", "t2"), q("5", "t3")];

  it("counts correct, incorrect and unanswered, and scores accuracy on attempted questions", () => {
    const report = buildQuizReport(questions, { "1": 1, "2": 1, "3": 0, "4": null }, 100);
    expect(report.correct).toBe(2);
    expect(report.incorrect).toBe(1);
    expect(report.unanswered).toBe(2);
    expect(report.scorePercent).toBe(40);
    expect(report.accuracy).toBe(67);
    expect(report.avgSecondsPerQuestion).toBe(20);
  });

  it("names strongest and weakest topics from the answers", () => {
    const report = buildQuizReport(questions, { "1": 1, "2": 1, "3": 0, "4": 0, "5": 1 }, 100);
    expect(report.strongest.map((t) => t.topic_id)).toEqual(["t1", "t3"]);
    expect(report.weakest.map((t) => t.topic_id)).toEqual(["t2"]);
    expect(report.recommended.map((t) => t.topic_id)).toEqual(["t2"]);
  });
});
