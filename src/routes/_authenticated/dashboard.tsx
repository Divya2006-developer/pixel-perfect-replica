import { useState, type FormEvent } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  ArrowRight,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Flame,
  History,
  ListChecks,
  Plus,
  Sparkles,
  Target,
  Timer,
  Trash2,
  TrendingDown,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable-client";
import { goalsQuery, modulesQuery, quizAttemptsQuery, settingsQuery } from "@/lib/queries";
import { formatDuration, moduleIcon, percent } from "@/lib/hub";
import { useHubData } from "@/hooks/use-hub-data";
import { useUserId } from "@/hooks/use-user";
import { ErrorBlock, LoadingBlock, Meter, Panel, PanelTitle, Pill, Ring, StatTile } from "@/components/app/bits";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard — Placement Hub" },
      { name: "description", content: "Your daily progress, quiz, weak topics, streak and goals." },
      { property: "og:title", content: "Dashboard — Placement Hub" },
      { property: "og:description", content: "Your daily progress, quiz, weak topics, streak and goals." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Dashboard,
});

function greeting(): string {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

function Dashboard() {
  const { data: session } = lovable.auth.useSession();
  const hub = useHubData();
  const { data: modules } = useQuery(modulesQuery());
  const { data: settings } = useQuery(settingsQuery());
  const { data: attempts } = useQuery(quizAttemptsQuery());

  if (hub.error) return <ErrorBlock error={hub.error} onRetry={hub.refetch} />;
  if (hub.isLoading || !hub.topics.data || !hub.progress.data) return <LoadingBlock label="Loading your dashboard" />;

  const topics = hub.topics.data;
  const progress = hub.progress.data;
  const firstName = (settings?.display_name ?? session?.user.name ?? "").trim().split(" ")[0];
  const completedIds = new Set(progress.filter((p) => p.completed).map((p) => p.topic_id));
  const completed = topics.filter((t) => completedIds.has(t.id)).length;
  const overall = percent(completed, topics.length);
  const goalMinutes = settings?.daily_goal_minutes ?? 60;
  const todaySeconds = hub.todayRow?.study_seconds ?? 0;
  const todayPct = Math.min(100, percent(todaySeconds, goalMinutes * 60));
  const topicById = new Map(topics.map((t) => [t.id, t]));
  const recent = [...progress]
    .sort((a, b) => b.last_studied_at.localeCompare(a.last_studied_at))
    .map((p) => topicById.get(p.topic_id))
    .filter((t) => t !== undefined)
    .slice(0, 5);
  const todayQuiz = attempts?.find((a) => a.mode === "daily" && a.track === "aptitude" && a.quiz_date === hub.today);
  const weak = hub.insights?.weak.slice(0, 4) ?? [];
  const priorities = hub.insights?.priorities ?? [];

  return (
    <div className="space-y-4 sm:space-y-5">
      <section className="bg-brand overflow-hidden rounded-3xl p-5 text-navy-foreground shadow-card sm:p-7">
        <div className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
          <div className="min-w-0">
            <p className="text-sm font-medium text-navy-foreground/75">
              {new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })}
            </p>
            <h1 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">
              {greeting()}
              {firstName ? `, ${firstName}` : ""}
            </h1>
            <p className="mt-2 max-w-lg text-sm text-navy-foreground/80">
              {priorities[0]
                ? `Start with ${priorities[0].topic.title} today — ${priorities[0].reason.toLowerCase()}.`
                : "Pick a module below and begin your first topic."}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button asChild className="rounded-full bg-card font-bold text-foreground hover:bg-card/90">
                <Link to="/quiz">
                  <Timer /> {todayQuiz?.status === "submitted" ? "See today's quiz report" : todayQuiz ? "Resume today's quiz" : "Take today's quiz"}
                </Link>
              </Button>
              {priorities[0] ? (
                <Button asChild variant="outline" className="rounded-full border-navy-foreground/30 bg-navy-foreground/10 text-navy-foreground hover:bg-navy-foreground/20 hover:text-navy-foreground">
                  <Link to="/topic/$slug" params={{ slug: priorities[0].topic.slug }}>
                    Continue learning <ArrowRight />
                  </Link>
                </Button>
              ) : null}
            </div>
          </div>
          <div className="flex items-center gap-4 rounded-2xl bg-navy-foreground/10 p-4 ring-1 ring-navy-foreground/15">
            <Flame className="size-9 shrink-0 text-flame" />
            <div>
              <p className="text-3xl leading-none font-extrabold tabular-nums">{hub.streak}</p>
              <p className="mt-1 text-xs font-medium text-navy-foreground/75">day study streak</p>
            </div>
          </div>
        </div>
      </section>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Panel className="flex items-center gap-4 sm:col-span-2">
          <Ring value={todayPct} label="Today's study goal" />
          <div className="min-w-0">
            <h2 className="text-sm font-bold">Today's learning</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {formatDuration(todaySeconds)} of your {goalMinutes}-minute goal
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              {hub.todayRow?.attempted ?? 0} questions answered, {hub.todayRow?.correct ?? 0} correct
            </p>
          </div>
        </Panel>
        <StatTile icon={CheckCircle2} label="Topics completed" value={`${completed}/${topics.length}`} hint={`${overall}% of all topics`} />
        <StatTile
          icon={Timer}
          label="Today's aptitude quiz"
          value={todayQuiz?.status === "submitted" ? `${todayQuiz.correct}/${todayQuiz.total}` : todayQuiz ? "In progress" : "Not taken"}
          hint={todayQuiz?.status === "submitted" ? `${percent(todayQuiz.correct, todayQuiz.total)}% score` : "A new quiz every day"}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel className="lg:col-span-2">
          <PanelTitle icon={Target}>Overall preparation</PanelTitle>
          <div className="mb-4 flex items-center gap-3">
            <Meter value={overall} tone="violet" className="h-3" />
            <span className="shrink-0 text-sm font-bold tabular-nums">{overall}%</span>
          </div>
          <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
            {(modules ?? [])
              .filter((m) => m.slug !== "coding")
              .map((m) => {
                const list = topics.filter((t) => t.module_slug === m.slug);
                const done = list.filter((t) => completedIds.has(t.id)).length;
                return (
                  <Link key={m.id} to="/learn/$module" params={{ module: m.slug }} className="group block">
                    <div className="mb-1 flex items-center justify-between gap-2 text-sm">
                      <span className="truncate font-medium group-hover:text-primary">{m.title}</span>
                      <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                        {done}/{list.length}
                      </span>
                    </div>
                    <Meter value={percent(done, list.length)} />
                  </Link>
                );
              })}
          </div>
        </Panel>
        <Panel>
          <PanelTitle icon={Sparkles}>Study next</PanelTitle>
          {priorities.length === 0 ? (
            <p className="text-sm text-muted-foreground">Recommendations appear once topics are available.</p>
          ) : (
            <ol className="space-y-2.5">
              {priorities.map((p, i) => (
                <li key={p.topic.id}>
                  <Link to="/topic/$slug" params={{ slug: p.topic.slug }} className="group grid grid-cols-[auto_minmax(0,1fr)] gap-3">
                    <span className="grid size-6 place-items-center rounded-full bg-primary-soft text-xs font-bold text-primary">{i + 1}</span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold group-hover:text-primary">{p.topic.title}</span>
                      <span className="block truncate text-xs text-muted-foreground">{p.reason}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          )}
        </Panel>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel>
          <PanelTitle icon={History}>Recently studied</PanelTitle>
          {recent.length === 0 ? (
            <p className="text-sm text-muted-foreground">Topics you open will show up here.</p>
          ) : (
            <ul className="space-y-2">
              {recent.map((t) => (
                <li key={t.id}>
                  <Link to="/topic/$slug" params={{ slug: t.slug }} className="group block rounded-lg px-2 py-1.5 hover:bg-muted">
                    <span className="block truncate text-sm font-semibold group-hover:text-primary">{t.title}</span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {t.module_title} · {t.category_title}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel>
          <PanelTitle icon={TrendingDown}>Weak topics</PanelTitle>
          {weak.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No weak topics yet. A topic appears here when your accuracy is below 60% over at least 5 questions.
            </p>
          ) : (
            <ul className="space-y-3">
              {weak.map((w) => (
                <li key={w.topic.id}>
                  <Link to="/topic/$slug" params={{ slug: w.topic.slug }} className="group block">
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-semibold group-hover:text-primary">{w.topic.title}</span>
                      <Pill tone="warning">{w.accuracy}%</Pill>
                    </div>
                    <Meter value={w.accuracy ?? 0} tone="warning" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Goals />
      </div>

      <section>
        <h2 className="mb-3 flex items-center gap-2 text-sm font-bold">
          <ListChecks className="size-4 text-violet" /> Learning modules
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {(modules ?? []).map((m) => {
            const Icon = moduleIcon(m.icon);
            const body = (
              <>
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                  <Icon className="size-5" />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-bold">{m.title}</span>
                  <span className="mt-0.5 line-clamp-2 block text-xs text-muted-foreground">{m.description}</span>
                </span>
              </>
            );
            const cls = "group flex items-start gap-3 rounded-2xl border bg-card p-4 shadow-card transition-colors hover:border-ring";
            return m.slug === "coding" ? (
              <Link key={m.id} to="/coding" className={cls}>
                {body}
              </Link>
            ) : (
              <Link key={m.id} to="/learn/$module" params={{ module: m.slug }} className={cls}>
                {body}
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}

function Goals() {
  const userId = useUserId();
  const queryClient = useQueryClient();
  const { data: goals, error } = useQuery(goalsQuery());
  const [title, setTitle] = useState("");
  const [due, setDue] = useState("");
  const refresh = () => void queryClient.invalidateQueries({ queryKey: ["goals"] });
  const fail = (e: unknown) => toast.error(e instanceof Error ? e.message : "Could not save the goal");

  const add = useMutation({
    mutationFn: async () => {
      const { error: e } = await supabase.from("goals").insert({ user_id: userId, title: title.trim(), due_date: due || null });
      if (e) throw new Error(e.message);
    },
    onSuccess: () => {
      setTitle("");
      setDue("");
      refresh();
    },
    onError: fail,
  });
  const toggle = useMutation({
    mutationFn: async (goal: { id: string; done: boolean }) => {
      const { error: e } = await supabase.from("goals").update({ done: !goal.done }).eq("id", goal.id);
      if (e) throw new Error(e.message);
    },
    onSuccess: refresh,
    onError: fail,
  });
  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error: e } = await supabase.from("goals").delete().eq("id", id);
      if (e) throw new Error(e.message);
    },
    onSuccess: refresh,
    onError: fail,
  });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (title.trim()) add.mutate();
  };
  const open = (goals ?? []).filter((g) => !g.done);
  const done = (goals ?? []).filter((g) => g.done).slice(0, 3);

  return (
    <Panel>
      <PanelTitle icon={CalendarCheck}>Upcoming goals</PanelTitle>
      {error ? <ErrorBlock error={error} /> : null}
      <ul className="space-y-1.5">
        {[...open, ...done].map((g) => (
          <li key={g.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2.5 rounded-lg px-1 py-1">
            <Checkbox checked={g.done} onCheckedChange={() => toggle.mutate(g)} aria-label={`Mark "${g.title}" ${g.done ? "not done" : "done"}`} />
            <span className="min-w-0">
              <span className={`block truncate text-sm ${g.done ? "text-muted-foreground line-through" : "font-medium"}`}>{g.title}</span>
              {g.due_date ? (
                <span className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Clock className="size-3" />
                  {new Date(`${g.due_date}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                </span>
              ) : null}
            </span>
            <Button variant="ghost" size="icon-sm" className="text-muted-foreground" aria-label={`Delete goal "${g.title}"`} onClick={() => remove.mutate(g.id)}>
              <Trash2 />
            </Button>
          </li>
        ))}
      </ul>
      {goals && goals.length === 0 ? <p className="mb-2 text-sm text-muted-foreground">Add a goal, like "Finish Percentages by Friday".</p> : null}
      <form onSubmit={submit} className="mt-3 grid grid-cols-[minmax(0,1fr)_auto] gap-2">
        <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="New goal" aria-label="Goal" maxLength={120} />
        <Button type="submit" size="icon" aria-label="Add goal" disabled={!title.trim() || add.isPending}>
          <Plus />
        </Button>
        <Input type="date" value={due} onChange={(e) => setDue(e.target.value)} aria-label="Due date" className="col-span-2" />
      </form>
    </Panel>
  );
}

