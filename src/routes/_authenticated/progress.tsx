import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { BookCheck, Clock, Code2, HelpCircle, Target, Timer, type LucideIcon } from "lucide-react";
import { quizAttemptsQuery, submissionsQuery } from "@/lib/queries";
import { pageHead } from "@/lib/head";
import { addDays, formatDuration, percent } from "@/lib/hub";
import { accuracy, type TopicInsight } from "@/lib/insights";
import { averageScore } from "@/lib/quiz-report";
import { useHubData } from "@/hooks/use-hub-data";
import { ErrorBlock, LoadingBlock, Meter, PageHeader, Panel, StatTile, TopicLink } from "@/components/app/bits";

export const Route = createFileRoute("/_authenticated/progress")({
  head: () => pageHead("Progress report", "Study time, accuracy, quiz scores, weak topics and what to study next."),
  component: ProgressPage,
});

function InsightList({ title, hint, items, empty }: { title: string; hint: string; items: TopicInsight[]; empty: string }) {
  return (
    <Panel>
      <h2 className="text-sm font-bold">{title}</h2>
      <p className="mb-2 text-xs text-muted-foreground">{hint}</p>
      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground">{empty}</p>
      ) : (
        <ul className="divide-y">
          {items.slice(0, 6).map((t) => (
            <li key={t.topic.id} className="py-2">
              <TopicLink slug={t.topic.slug} className="block text-sm font-semibold hover:text-primary">{t.topic.title}</TopicLink>
              <p className="text-xs text-muted-foreground">{t.reason}</p>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

function Score({ icon: Icon, label, value }: { icon: LucideIcon; label: string; value: number | null }) {
  return <StatTile icon={Icon} label={label} value={value === null ? "—" : `${value}%`} hint={value === null ? "No quizzes in this period" : "Average quiz score"} />;
}

function ProgressPage() {
  const hub = useHubData();
  const quizzes = useQuery(quizAttemptsQuery());
  const submissions = useQuery(submissionsQuery());

  if (hub.error) return <ErrorBlock error={hub.error} onRetry={hub.refetch} />;
  if (hub.isLoading || !hub.topics.data || !hub.insights) return <LoadingBlock label="Loading your report" />;

  const topics = hub.topics.data;
  const stats = hub.stats.data ?? [];
  const activity = hub.activity.data ?? [];
  const insights = hub.insights;
  const today = hub.today;
  const completed = (hub.progress.data ?? []).filter((p) => p.completed).length;
  const attempted = stats.reduce((n, s) => n + s.attempted, 0);
  const correct = stats.reduce((n, s) => n + s.correct, 0);
  const studySeconds = activity.reduce((n, d) => n + d.study_seconds, 0);
  const solved = new Set((submissions.data ?? []).filter((s) => s.status === "accepted").map((s) => s.problem_id)).size;
  const scored = (quizzes.data ?? [])
    .filter((a) => a.submitted_at !== null)
    .map((a) => ({ quiz_date: a.quiz_date, total: a.total ?? 0, correct: a.correct ?? 0 }));
  const todayScore = averageScore(scored, today, today);
  const thisWeek = averageScore(scored, addDays(today, -6), today);
  const lastWeek = averageScore(scored, addDays(today, -13), addDays(today, -7));
  const month = averageScore(scored, addDays(today, -29), today);
  const prevMonth = averageScore(scored, addDays(today, -59), addDays(today, -30));
  const byDay = new Map(activity.map((d) => [d.day, d]));
  const days = Array.from({ length: 14 }, (_, i) => addDays(today, i - 13));
  const maxSeconds = Math.max(1, ...days.map((d) => byDay.get(d)?.study_seconds ?? 0));
  const topicById = new Map(topics.map((t) => [t.id, t]));
  const rows = stats
    .filter((s) => s.attempted > 0)
    .map((s) => ({ topic: topicById.get(s.topic_id), attempted: s.attempted, correct: s.correct, pct: accuracy(s.correct, s.attempted) ?? 0 }))
    .sort((a, b) => a.pct - b.pct);
  const change = (now: number | null, before: number | null) =>
    now === null || before === null ? "Not enough quizzes yet to compare." : now === before ? "No change." : `${now > before ? "Up" : "Down"} ${Math.abs(now - before)} points.`;

  return (
    <div className="space-y-4">
      <PageHeader eyebrow="Report" title="Your progress" description="Everything here is calculated from your own study time, answers, quizzes and submissions." />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <StatTile icon={Clock} label="Study time" value={formatDuration(studySeconds)} hint="Last 60 days" />
        <StatTile icon={BookCheck} label="Topics completed" value={`${completed}/${topics.length}`} hint={`${percent(completed, topics.length)}% of all topics`} />
        <StatTile icon={HelpCircle} label="Questions attempted" value={attempted} />
        <StatTile icon={Target} label="Answered correctly" value={correct} hint={attempted ? `${percent(correct, attempted)}% accuracy` : undefined} />
        <StatTile icon={Code2} label="Coding problems solved" value={solved} />
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Score icon={Timer} label="Today's quiz" value={todayScore} />
        <Score icon={Timer} label="This week" value={thisWeek} />
        <Score icon={Timer} label="Last week" value={lastWeek} />
        <Score icon={Timer} label="Last 30 days" value={month} />
      </div>
      <Panel>
        <h2 className="text-sm font-bold">Quiz trend</h2>
        <p className="mt-1 text-sm text-muted-foreground">Week on week: {change(thisWeek, lastWeek)}</p>
        <p className="text-sm text-muted-foreground">Month on month: {change(month, prevMonth)}</p>
      </Panel>

      <Panel>
        <h2 className="mb-3 text-sm font-bold">Study time, last 14 days</h2>
        <div className="grid h-32 grid-cols-14 items-end gap-1" style={{ gridTemplateColumns: "repeat(14, minmax(0, 1fr))" }}>
          {days.map((d) => {
            const seconds = byDay.get(d)?.study_seconds ?? 0;
            return (
              <div key={d} className="flex h-full flex-col justify-end" title={`${d}: ${formatDuration(seconds)}`}>
                <div className="rounded-t bg-primary" style={{ height: `${Math.max(seconds > 0 ? 4 : 0, (seconds / maxSeconds) * 100)}%` }} />
                <span className="mt-1 text-center text-[10px] text-muted-foreground tabular-nums">{d.slice(8)}</span>
              </div>
            );
          })}
        </div>
      </Panel>

      <h2 className="pt-2 text-lg font-extrabold tracking-tight">This week's report</h2>
      <div className="grid gap-3 md:grid-cols-2">
        <InsightList title="Study these first" hint="Your recommended daily priorities" items={insights.priorities} empty="Answer some practice questions to get priorities." />
        <InsightList title="Weak topics" hint="Accuracy below 60% after at least 5 answers" items={insights.weak} empty="No weak topics found yet." />
        <InsightList title="Improving" hint="Accuracy rose compared with the week before" items={insights.improving} empty="No topic has improved week on week yet." />
        <InsightList title="Needs revision" hint="Not practised for two weeks or more" items={insights.revision} empty="Nothing is due for revision." />
        <InsightList title="Not studied yet" hint="Topics you have not opened" items={insights.notStudied} empty="You have opened every topic." />
        <InsightList title="Strong topics" hint="Accuracy of 80% or more" items={insights.strong} empty="No strong topics yet — keep practising." />
      </div>

      <Panel>
        <h2 className="mb-2 text-sm font-bold">Topic-wise accuracy</h2>
        {rows.length === 0 ? (
          <p className="text-sm text-muted-foreground">Answer practice or quiz questions to see your accuracy by topic.</p>
        ) : (
          <ul className="space-y-3">
            {rows.map((r, i) => (
              <li key={r.topic?.id ?? i}>
                <div className="mb-1 grid grid-cols-[minmax(0,1fr)_auto] gap-2 text-sm">
                  {r.topic ? <TopicLink slug={r.topic.slug} className="truncate font-medium hover:text-primary">{r.topic.title}</TopicLink> : <span>Removed topic</span>}
                  <span className="text-muted-foreground tabular-nums">{r.correct}/{r.attempted} · {r.pct}%</span>
                </div>
                <Meter value={r.pct} tone={r.pct < 60 ? "danger" : r.pct >= 80 ? "success" : "warning"} />
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
