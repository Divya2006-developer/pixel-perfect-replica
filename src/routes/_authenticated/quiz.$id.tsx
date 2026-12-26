import { useEffect, useRef, useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, Award, CheckCircle2, Clock, Gauge, Lightbulb, ListChecks, SearchX, Target, Timer, XCircle } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import { quizAttemptQuery, topicsQuery, type PracticeQuestion, type QuizAttempt, type TopicOverview } from "@/lib/queries";
import { QUIZ_TRACKS, formatClock, formatDuration } from "@/lib/hub";
import { buildQuizReport, type TopicResult } from "@/lib/quiz-report";
import { DifficultyBadge, EmptyState, ErrorBlock, LoadingBlock, Meter, PageHeader, Panel, PanelTitle, Pill, StatTile, TopicLink } from "@/components/app/bits";
import { Markdown } from "@/components/app/markdown";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/quiz/$id")({
  head: () => ({
    meta: [
      { title: "Quiz — Placement Hub" },
      { name: "description", content: "Timed quiz with a detailed report." },
      { property: "og:title", content: "Quiz — Placement Hub" },
      { property: "og:description", content: "Timed quiz with a detailed report." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: QuizPage,
});

const LETTERS = ["A", "B", "C", "D", "E", "F"];

function numberMap(value: Json): Record<string, number> {
  const out: Record<string, number> = {};
  if (value && typeof value === "object" && !Array.isArray(value)) {
    for (const [key, v] of Object.entries(value)) if (typeof v === "number") out[key] = v;
  }
  return out;
}

function trackTitle(track: string): string {
  return QUIZ_TRACKS.find((t) => t.id === track)?.title ?? track;
}

function QuizPage() {
  const { id } = Route.useParams();
  const quiz = useQuery(quizAttemptQuery(id));
  const topics = useQuery(topicsQuery());

  if (quiz.error) return <ErrorBlock error={quiz.error} onRetry={() => void quiz.refetch()} />;
  if (quiz.isLoading || quiz.data === undefined) return <LoadingBlock />;
  if (!quiz.data) {
    return (
      <EmptyState icon={SearchX} title="Quiz not found">
        <Link to="/quiz" className="font-semibold text-primary hover:underline">
          Back to quizzes
        </Link>
      </EmptyState>
    );
  }
  const { attempt, questions } = quiz.data;
  return attempt.status === "submitted" ? (
    <Report attempt={attempt} questions={questions} topics={topics.data ?? []} />
  ) : (
    <Runner key={attempt.id} attempt={attempt} questions={questions} />
  );
}

function Runner({ attempt, questions }: { attempt: QuizAttempt; questions: PracticeQuestion[] }) {
  const queryClient = useQueryClient();
  const storageKey = `ph-quiz-${attempt.id}`;
  const startedMs = new Date(attempt.started_at).getTime();
  const endsAt = startedMs + attempt.duration_seconds * 1000;
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [index, setIndex] = useState(0);
  const [confirming, setConfirming] = useState(false);
  const [remaining, setRemaining] = useState(() => Math.max(0, Math.ceil((endsAt - Date.now()) / 1000)));
  const answersRef = useRef<Record<string, number>>({});
  const times = useRef<Record<string, number>>({});
  const shownAt = useRef(Date.now());
  const autoFired = useRef(false);
  const current = questions[index];

  const save = () => {
    try {
      localStorage.setItem(storageKey, JSON.stringify({ answers: answersRef.current, times: times.current }));
    } catch {
      // Storage can be unavailable; the quiz still works without it.
    }
  };
  const trackTime = () => {
    if (current) {
      times.current[current.id] = (times.current[current.id] ?? 0) + Math.round((Date.now() - shownAt.current) / 1000);
    }
    shownAt.current = Date.now();
  };

  // Restore answers after a reload so that a refresh does not lose the attempt.
  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (!raw) return;
      const saved = JSON.parse(raw) as { answers?: Json; times?: Json };
      answersRef.current = numberMap(saved.answers ?? null);
      times.current = numberMap(saved.times ?? null);
      setAnswers(answersRef.current);
    } catch {
      // Ignore unreadable saved state.
    }
  }, [storageKey]);

  const { mutate: submitQuiz, isPending } = useMutation({
    mutationFn: async (auto: boolean) => {
      trackTime();
      const taken = Math.min(attempt.duration_seconds, Math.max(0, Math.round((Date.now() - startedMs) / 1000)));
      const { error } = await supabase.rpc("submit_quiz", {
        _attempt: attempt.id,
        _answers: answersRef.current,
        _times: times.current,
        _time_taken: taken,
        _auto: auto,
      });
      if (error) throw new Error(error.message);
    },
    onSuccess: async () => {
      try {
        localStorage.removeItem(storageKey);
      } catch {
        // Nothing to clear.
      }
      await Promise.all(
        [["quiz-attempt", attempt.id], ["quiz-attempts"], ["topic-stats"], ["activity"], ["progress"]].map((queryKey) =>
          queryClient.invalidateQueries({ queryKey }),
        ),
      );
    },
    onError: (error) => toast.error(`Could not submit the quiz: ${error.message}. Check your connection and try again.`),
  });

  useEffect(() => {
    const tick = () => setRemaining(Math.max(0, Math.ceil((endsAt - Date.now()) / 1000)));
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [endsAt]);

  useEffect(() => {
    if (remaining === 0 && !autoFired.current) {
      autoFired.current = true;
      submitQuiz(true);
    }
  }, [remaining, submitQuiz]);

  if (!current) {
    return (
      <EmptyState icon={SearchX} title="This quiz has no questions">
        <Link to="/quiz" className="font-semibold text-primary hover:underline">
          Back to quizzes
        </Link>
      </EmptyState>
    );
  }

  const timeUp = remaining === 0;
  const answered = questions.filter((q) => answers[q.id] !== undefined).length;
  const unanswered = questions.length - answered;
  const goTo = (next: number) => {
    trackTime();
    save();
    setIndex(next);
    setConfirming(false);
  };
  const pick = (option: number) => {
    const next = { ...answersRef.current };
    if (next[current.id] === option) delete next[current.id];
    else next[current.id] = option;
    answersRef.current = next;
    setAnswers(next);
    save();
  };

  return (
    <div className="space-y-4">
      <div className="sticky top-14 z-20 -mx-3 border-b bg-background/95 px-3 py-2.5 backdrop-blur-md sm:-mx-6 sm:px-6">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
          <div className="min-w-0">
            <p className="truncate text-sm font-bold">
              {trackTitle(attempt.track)} · {attempt.mode === "daily" ? "Daily quiz" : "Extra practice"}
            </p>
            <p className="text-xs text-muted-foreground">
              {answered} of {questions.length} answered
            </p>
          </div>
          <div
            role="timer"
            aria-label="Time remaining"
            className={cn(
              "flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-extrabold tabular-nums",
              remaining <= 60 ? "bg-warning-soft text-warning" : "bg-primary-soft text-primary",
            )}
          >
            <Timer className="size-4" />
            {formatClock(remaining)}
          </div>
        </div>
      </div>

      <article className="rounded-2xl border bg-card p-4 shadow-card sm:p-5">
        <div className="mb-2 flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-bold text-muted-foreground">
            Question {index + 1} of {questions.length}
          </span>
          <DifficultyBadge level={current.difficulty} />
        </div>
        <Markdown className="font-medium">{current.question}</Markdown>
        <div className="mt-3 grid gap-2" role="radiogroup" aria-label={`Options for question ${index + 1}`}>
          {current.options.map((option, i) => {
            const chosen = answers[current.id] === i;
            return (
              <button
                key={i}
                type="button"
                role="radio"
                aria-checked={chosen}
                disabled={timeUp || isPending}
                onClick={() => pick(i)}
                className={cn(
                  "grid cursor-pointer grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-xl border px-3 py-2.5 text-left text-sm transition-colors disabled:cursor-default",
                  chosen ? "border-primary bg-primary-soft" : "hover:border-ring hover:bg-muted/60",
                )}
              >
                <span
                  className={cn(
                    "grid size-6 place-items-center rounded-full border text-xs font-bold",
                    chosen && "border-primary bg-primary text-primary-foreground",
                  )}
                >
                  {LETTERS[i] ?? i + 1}
                </span>
                <span className="min-w-0 break-words">{option}</span>
              </button>
            );
          })}
        </div>
        <div className="mt-4 flex items-center justify-between gap-2">
          <Button variant="outline" onClick={() => goTo(index - 1)} disabled={index === 0}>
            <ArrowLeft /> Previous
          </Button>
          {index < questions.length - 1 ? (
            <Button onClick={() => goTo(index + 1)}>
              Next <ArrowRight />
            </Button>
          ) : (
            <Button onClick={() => setConfirming(true)} disabled={isPending}>
              Finish
            </Button>
          )}
        </div>
      </article>

      <Panel>
        <PanelTitle icon={ListChecks}>Questions</PanelTitle>
        <div className="flex flex-wrap gap-2">
          {questions.map((q, i) => {
            const isAnswered = answers[q.id] !== undefined;
            return (
              <button
                key={q.id}
                type="button"
                onClick={() => goTo(i)}
                aria-label={`Question ${i + 1}, ${isAnswered ? "answered" : "not answered"}`}
                aria-current={i === index ? "true" : undefined}
                className={cn(
                  "grid size-9 cursor-pointer place-items-center rounded-lg border text-sm font-bold tabular-nums transition-colors",
                  isAnswered ? "border-primary bg-primary text-primary-foreground" : "bg-card text-muted-foreground hover:bg-muted",
                  i === index && "ring-3 ring-ring ring-offset-2 ring-offset-background",
                )}
              >
                {i + 1}
              </button>
            );
          })}
        </div>
        <p className="mt-3 text-xs text-muted-foreground">Filled squares are answered. Tap a number to jump to that question.</p>
        <div className="mt-4 border-t pt-4">
          {confirming ? (
            <div className="rounded-xl bg-muted/70 p-3.5">
              <p className="text-sm font-semibold">
                {unanswered > 0
                  ? `Submit now? ${unanswered} ${unanswered === 1 ? "question is" : "questions are"} still unanswered.`
                  : "Submit now? You have answered every question."}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button onClick={() => submitQuiz(false)} disabled={isPending}>
                  {isPending ? "Submitting…" : "Yes, submit"}
                </Button>
                <Button variant="outline" onClick={() => setConfirming(false)} disabled={isPending}>
                  Keep going
                </Button>
              </div>
            </div>
          ) : (
            <Button onClick={() => (timeUp ? submitQuiz(true) : setConfirming(true))} disabled={isPending}>
              {isPending ? "Submitting…" : "Submit quiz"}
            </Button>
          )}
        </div>
      </Panel>
    </div>
  );
}

function TopicRows({ rows, empty }: { rows: TopicResult[]; empty: string }) {
  if (rows.length === 0) return <p className="text-sm text-muted-foreground">{empty}</p>;
  return (
    <ul className="space-y-3">
      {rows.map((t) => (
        <li key={t.topic_id}>
          <div className="mb-1 grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-2 text-sm">
            {t.topic_slug ? (
              <TopicLink slug={t.topic_slug} className="truncate font-semibold hover:underline">
                {t.topic_title}
              </TopicLink>
            ) : (
              <span className="truncate font-semibold">{t.topic_title}</span>
            )}
            <span className="font-bold tabular-nums">
              {t.correct}/{t.total} · {t.accuracy}%
            </span>
          </div>
          <Meter value={t.accuracy} tone={t.accuracy >= 80 ? "success" : t.accuracy >= 60 ? "primary" : "warning"} />
        </li>
      ))}
    </ul>
  );
}

function Report({ attempt, questions, topics }: { attempt: QuizAttempt; questions: PracticeQuestion[]; topics: TopicOverview[] }) {
  const answers = numberMap(attempt.answers);
  const spent = numberMap(attempt.time_spent);
  const topicById = new Map(topics.map((t) => [t.id, t]));
  const report = buildQuizReport(
    questions.map((q) => {
      const topic = topicById.get(q.topic_id);
      return {
        id: q.id,
        correct_index: q.correct_index,
        topic_id: q.topic_id,
        topic_title: topic?.title ?? "Topic",
        topic_slug: topic?.slug ?? "",
        category_title: topic?.category_title ?? "",
      };
    }),
    answers,
    attempt.time_taken_seconds,
  );

  return (
    <div className="space-y-4 sm:space-y-5">
      <PageHeader
        eyebrow={`${trackTitle(attempt.track)} · ${attempt.mode === "daily" ? "Daily quiz" : "Extra practice"}`}
        title="Quiz report"
        description={`${new Date(`${attempt.quiz_date}T00:00:00`).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}${attempt.auto_submitted ? " · submitted automatically when the time ran out" : ""}`}
        back={
          <Link to="/quiz" className="mb-3 inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground">
            <ArrowLeft className="size-3.5" /> All quizzes
          </Link>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile icon={Award} label="Total marks" value={`${report.correct} / ${report.total}`} hint={`${report.scorePercent}% score`} />
        <StatTile icon={Target} label="Accuracy" value={`${report.accuracy}%`} hint="of attempted questions" />
        <StatTile icon={Clock} label="Time taken" value={formatDuration(attempt.time_taken_seconds)} hint={`of ${formatDuration(attempt.duration_seconds)}`} />
        <StatTile icon={Gauge} label="Average per question" value={`${report.avgSecondsPerQuestion}s`} />
      </div>
      <div className="flex flex-wrap gap-2">
        <Pill tone="success">{report.correct} correct</Pill>
        <Pill tone="warning">{report.incorrect} incorrect</Pill>
        <Pill>{report.unanswered} unanswered</Pill>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel>
          <PanelTitle icon={Target}>Topic-wise performance</PanelTitle>
          <TopicRows rows={report.topics} empty="No topics in this quiz." />
        </Panel>
        <Panel>
          <PanelTitle icon={Lightbulb}>Suggestions for improvement</PanelTitle>
          <ul className="list-disc space-y-1.5 pl-5 text-sm">
            {report.suggestions.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
          <h3 className="mt-4 mb-2 text-sm font-bold">Study next</h3>
          {report.recommended.length === 0 ? (
            <p className="text-sm text-muted-foreground">No topic scored below 60% in this quiz.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {report.recommended.map((t) =>
                t.topic_slug ? (
                  <TopicLink key={t.topic_id} slug={t.topic_slug} className="rounded-full border px-3 py-1 text-sm font-semibold hover:bg-muted">
                    {t.topic_title}
                  </TopicLink>
                ) : null,
              )}
            </div>
          )}
        </Panel>
        <Panel>
          <PanelTitle icon={CheckCircle2}>Strongest topics</PanelTitle>
          <TopicRows rows={report.strongest} empty="No topic reached 80% in this quiz." />
        </Panel>
        <Panel>
          <PanelTitle icon={XCircle}>Weakest topics</PanelTitle>
          <TopicRows rows={report.weakest} empty="No topic scored below 60% in this quiz." />
        </Panel>
      </div>

      <section className="space-y-3">
        <h2 className="text-lg font-bold">Answers and explanations</h2>
        {questions.map((q, i) => {
          const picked = answers[q.id];
          const isCorrect = picked === q.correct_index;
          return (
            <article key={q.id} className="rounded-2xl border bg-card p-4 shadow-card sm:p-5">
              <div className="mb-2 flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-bold text-muted-foreground">Q{i + 1}</span>
                <DifficultyBadge level={q.difficulty} />
                {picked === undefined ? <Pill>Unanswered</Pill> : isCorrect ? <Pill tone="success">Correct</Pill> : <Pill tone="warning">Incorrect</Pill>}
                {spent[q.id] !== undefined ? <span className="text-xs text-muted-foreground">{spent[q.id]}s</span> : null}
              </div>
              <Markdown className="font-medium">{q.question}</Markdown>
              <ul className="mt-3 grid gap-2">
                {q.options.map((option, o) => (
                  <li
                    key={o}
                    className={cn(
                      "grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-xl border px-3 py-2 text-sm",
                      o === q.correct_index && "border-success bg-success-soft",
                      o === picked && o !== q.correct_index && "border-destructive bg-danger-soft",
                    )}
                  >
                    <span className="grid size-6 place-items-center rounded-full border text-xs font-bold">{LETTERS[o] ?? o + 1}</span>
                    <span className="min-w-0 break-words">
                      {option}
                      {o === q.correct_index ? <span className="font-semibold"> — correct answer</span> : null}
                      {o === picked && o !== q.correct_index ? <span className="font-semibold"> — your answer</span> : null}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="mt-3 rounded-xl bg-muted/70 p-3.5">
                <p className="mb-1 text-xs font-bold uppercase tracking-wide text-muted-foreground">Explanation</p>
                <Markdown>{q.explanation || "No explanation has been added for this question yet."}</Markdown>
                {q.source ? <p className="mt-2 text-xs text-muted-foreground">Source: {q.source}</p> : null}
              </div>
            </article>
          );
        })}
      </section>
    </div>
  );
}
