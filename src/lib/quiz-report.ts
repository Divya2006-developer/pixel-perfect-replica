// Turns a submitted quiz into its report. Everything is derived from the answers given.

export interface ReportQuestion {
  id: string;
  correct_index: number;
  topic_id: string;
  topic_title: string;
  topic_slug: string;
  category_title: string;
}

export interface TopicResult {
  topic_id: string;
  topic_title: string;
  topic_slug: string;
  category_title: string;
  total: number;
  correct: number;
  accuracy: number;
}

export interface QuizReport {
  total: number;
  correct: number;
  incorrect: number;
  unanswered: number;
  /** Share of all questions answered correctly, 0-100. */
  scorePercent: number;
  /** Share of attempted questions answered correctly, 0-100. */
  accuracy: number;
  avgSecondsPerQuestion: number;
  topics: TopicResult[];
  strongest: TopicResult[];
  weakest: TopicResult[];
  suggestions: string[];
  recommended: TopicResult[];
}

export function buildQuizReport(
  questions: ReportQuestion[],
  answers: Record<string, number | null | undefined>,
  timeTakenSeconds: number,
): QuizReport {
  let correct = 0;
  let incorrect = 0;
  let unanswered = 0;
  const byTopic = new Map<string, TopicResult>();

  for (const q of questions) {
    const picked = answers[q.id];
    const isCorrect = picked === q.correct_index;
    if (picked === null || picked === undefined) unanswered += 1;
    else if (isCorrect) correct += 1;
    else incorrect += 1;

    const row =
      byTopic.get(q.topic_id) ??
      ({
        topic_id: q.topic_id,
        topic_title: q.topic_title,
        topic_slug: q.topic_slug,
        category_title: q.category_title,
        total: 0,
        correct: 0,
        accuracy: 0,
      } satisfies TopicResult);
    row.total += 1;
    if (isCorrect) row.correct += 1;
    byTopic.set(q.topic_id, row);
  }

  const total = questions.length;
  const attempted = correct + incorrect;
  const topics = [...byTopic.values()].map((t) => ({ ...t, accuracy: Math.round((t.correct / t.total) * 100) }));
  topics.sort((a, b) => b.accuracy - a.accuracy || b.total - a.total || a.topic_title.localeCompare(b.topic_title));

  const strongest = topics.filter((t) => t.accuracy >= 80).slice(0, 3);
  const weakest = [...topics]
    .reverse()
    .filter((t) => t.accuracy < 60)
    .slice(0, 3);

  const suggestions: string[] = [];
  const accuracyPct = attempted > 0 ? Math.round((correct / attempted) * 100) : 0;
  const avg = total > 0 ? Math.round(timeTakenSeconds / total) : 0;
  if (unanswered > 0 && unanswered >= Math.ceil(total * 0.2)) {
    suggestions.push(
      `You left ${unanswered} of ${total} questions unanswered. Do a first pass of the quick ones, then return to the long ones.`,
    );
  }
  if (attempted > 0 && accuracyPct < 60) {
    suggestions.push(
      `Accuracy on attempted questions was ${accuracyPct}%. Slow down and re-read the solved examples before more timed practice.`,
    );
  }
  if (attempted > 0 && accuracyPct >= 85 && unanswered === 0) {
    suggestions.push("Strong attempt. Shorten the timer or add more questions next time to build speed.");
  }
  for (const t of weakest) {
    suggestions.push(`Revise ${t.topic_title}: ${t.correct} of ${t.total} correct in this quiz.`);
  }
  if (suggestions.length === 0) {
    suggestions.push("Solid, balanced attempt. Keep the daily habit and review any question you guessed.");
  }

  return {
    total,
    correct,
    incorrect,
    unanswered,
    scorePercent: total > 0 ? Math.round((correct / total) * 100) : 0,
    accuracy: accuracyPct,
    avgSecondsPerQuestion: avg,
    topics,
    strongest,
    weakest,
    suggestions,
    recommended: weakest,
  };
}

export interface ScoredAttempt {
  quiz_date: string;
  total: number;
  correct: number;
}

/** Average score (0-100) of the quizzes taken from `fromDay` to `toDay` inclusive; null when there are none. */
export function averageScore(attempts: ScoredAttempt[], fromDay: string, toDay: string): number | null {
  const inRange = attempts.filter((a) => a.total > 0 && a.quiz_date >= fromDay && a.quiz_date <= toDay);
  if (inRange.length === 0) return null;
  return Math.round(inRange.reduce((sum, a) => sum + (a.correct / a.total) * 100, 0) / inRange.length);
}
