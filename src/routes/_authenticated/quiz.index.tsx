import { useState } from "react";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, History, Timer, TrendingUp } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { quizAttemptsQuery, settingsQuery } from "@/lib/queries";
import { QUIZ_TRACKS, addDays, formatDuration, localDay, percent, type QuizTrack } from "@/lib/hub";
import { averageScore } from "@/lib/quiz-report";
import { useUserId } from "@/hooks/use-user";
import { EmptyState, ErrorBlock, LoadingBlock, PageHeader, Panel, PanelTitle, Pill } from "@/components/app/bits";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/quiz/")({
  head: () => ({
    meta: [
      { title: "Daily quiz — Placement Hub" },
      { name: "description", content: "A fresh timed quiz every day for aptitude, technical and AI, with your score history." },
      { property: "og:title", content: "Daily quiz — Placement Hub" },
      { property: "og:description", content: "A fresh timed quiz every day for aptitude, technical and AI, with your score history." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: QuizHub,
});

const COUNTS = [5, 10, 15, 20];
const MINUTES = [5, 10, 15, 20, 30];

function Choice({ label, values, value, unit, onPick }: { label: string; values: number[]; value: number; unit: string; onPick: (v: number) => void }) {
  return (
    <div>
      <p className="mb-1.5 text-xs font-semibold text-muted-foreground">{label}</p>
      <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label={label}>
        {values.map((v) => (
          <button
            key={v}
            type="button"
            role="radio"
            aria-checked={v === value}
            onClick={() => onPick(v)}
            className={cn(
              "cursor-pointer rounded-full border px-3 py-1 text-sm font-semibold transition-colors",
              v === value ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:bg-muted",
            )}
          >
            {v} {unit}
          </button>
        ))}
      </div>
    </div>
  );
}

function scoreText(value: number | null): string {
  return value === null ? "No quizzes" : `${value}%`;
}

function QuizHub() {
  const userId = useUserId();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const attempts = useQuery(quizAttemptsQuery());
  const settings = useQuery(settingsQuery());
  const [countPick, setCountPick] = useState<number | null>(null);
  const [minutesPick, setMinutesPick] = useState<number | null>(null);
  const count = countPick ?? settings.data?.quiz_question_count ?? 10;
  const minutes = minutesPick ?? settings.data?.quiz_minutes ?? 10;
  const today = localDay();

  const start = useMutation({
    mutationFn: async ({ track, mode }: { track: QuizTrack; mode: "daily" | "practice" }) => {
      // Remember the chosen length; the quiz still starts if this fails.
      await supabase
        .from("user_settings")
        .upsert({ user_id: userId, quiz_minutes: minutes, quiz_question_count: count }, { onConflict: "user_id" });
      const { data, error } = await supabase.rpc("start_quiz", {
        _track: track,
        _mode: mode,
        _count: count,
        _minutes: minutes,
        _day: today,
      });
      if (error) throw new Error(error.message);
      return data;
    },
    onSuccess: (id) => {
      void queryClient.invalidateQueries({ queryKey: ["quiz-attempts"] });
      void queryClient.invalidateQueries({ queryKey: ["settings"] });
      void navigate({ to: "/quiz/$id", params: { id } });
    },
    onError: (error) => toast.error(error.message),
  });

  if (attempts.error) return <ErrorBlock error={attempts.error} onRetry={() => void attempts.refetch()} />;
  if (attempts.isLoading || !attempts.data) return <LoadingBlock />;

  const all = attempts.data;
  const done = all.filter((a) => a.status === "submitted");
  const thisWeek = averageScore(done, addDays(today, -6), today);
  const lastWeek = averageScore(done, addDays(today, -13), addDays(today, -7));
  const month = averageScore(done, addDays(today, -29), today);
  const todayAvg = averageScore(done, today, today);
  const change = thisWeek !== null && lastWeek !== null ? thisWeek - lastWeek : null;

  return (
    <div className="space-y-4 sm:space-y-5">
      <PageHeader
        eyebrow="Timed practice"
        title="Daily quiz"
        description="One fresh quiz a day in each area, picked from questions you have seen least. Results feed your weak-topic report."
      />

      <Panel>
        <PanelTitle icon={Timer}>Quiz length</PanelTitle>
        <div className="grid gap-4 sm:grid-cols-2">
          <Choice label="Questions" values={COUNTS} value={count} unit="" onPick={setCountPick} />
          <Choice label="Time limit" values={MINUTES} value={minutes} unit="min" onPick={setMinutesPick} />
        </div>
        <p className="mt-3 text-xs text-muted-foreground">The quiz submits itself when the time runs out.</p>
      </Panel>

      <div className="grid gap-3 md:grid-cols-3">
        {QUIZ_TRACKS.map((track) => {
          const daily = all.find((a) => a.mode === "daily" && a.track === track.id && a.quiz_date === today);
          return (
            <Panel key={track.id} className="flex flex-col">
              <div className="mb-1 flex flex-wrap items-center gap-2">
                <h2 className="text-base font-bold">{track.title}</h2>
                {daily?.status === "submitted" ? (
                  <Pill tone="success">
                    Done today: {daily.correct}/{daily.total}
                  </Pill>
                ) : daily ? (
                  <Pill tone="warning">In progress</Pill>
                ) : null}
              </div>
              <p className="mb-4 flex-1 text-sm text-muted-foreground">{track.blurb}</p>
              <div className="flex flex-wrap gap-2">
                {daily ? (
                  <Button asChild>
                    <Link to="/quiz/$id" params={{ id: daily.id }}>
                      {daily.status === "submitted" ? "View today's report" : "Continue quiz"} <ArrowRight />
                    </Link>
                  </Button>
                ) : (
                  <Button onClick={() => start.mutate({ track: track.id, mode: "daily" })} disabled={start.isPending}>
                    Start today's quiz <ArrowRight />
                  </Button>
                )}
                <Button variant="outline" onClick={() => start.mutate({ track: track.id, mode: "practice" })} disabled={start.isPending}>
                  Extra practice
                </Button>
              </div>
            </Panel>
          );
        })}
      </div>

      <Panel>
        <PanelTitle icon={TrendingUp}>Performance</PanelTitle>
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { label: "Today", value: scoreText(todayAvg) },
            { label: "Last 7 days", value: scoreText(thisWeek) },
            { label: "7 days before", value: scoreText(lastWeek) },
            { label: "Last 30 days", value: scoreText(month) },
          ].map((row) => (
            <div key={row.label} className="rounded-xl bg-muted/60 p-3">
              <dt className="text-xs font-medium text-muted-foreground">{row.label}</dt>
              <dd className="mt-1 text-xl font-extrabold tabular-nums">{row.value}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-3 text-sm text-muted-foreground">
          {change === null
            ? "Take quizzes in two consecutive weeks to see a weekly comparison."
            : change > 0
              ? `Your average score is up ${change} points on the week before.`
              : change < 0
                ? `Your average score is down ${Math.abs(change)} points on the week before.`
                : "Your average score is the same as the week before."}
        </p>
      </Panel>

      <Panel>
        <PanelTitle icon={History}>Quiz history</PanelTitle>
        {done.length === 0 ? (
          <EmptyState icon={History} title="No quizzes yet">
            Finish your first quiz and its report will appear here.
          </EmptyState>
        ) : (
          <ul className="divide-y">
            {done.slice(0, 20).map((a) => (
              <li key={a.id}>
                <Link
                  to="/quiz/$id"
                  params={{ id: a.id }}
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-lg px-2 py-2.5 hover:bg-muted"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold">
                      {QUIZ_TRACKS.find((t) => t.id === a.track)?.title ?? a.track} · {a.mode === "daily" ? "Daily quiz" : "Extra practice"}
                    </span>
                    <span className="block text-xs text-muted-foreground">
                      {new Date(`${a.quiz_date}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })} ·{" "}
                      {formatDuration(a.time_taken_seconds)}
                    </span>
                  </span>
                  <span className="text-sm font-bold tabular-nums">
                    {a.correct}/{a.total} · {percent(a.correct, a.total)}%
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
