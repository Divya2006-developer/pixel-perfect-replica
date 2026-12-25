import { useEffect, useMemo, useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { BookOpen, CheckCircle2, ChevronDown, Circle, ExternalLink, FileQuestion, SearchX } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import {
  hrAnswersQuery,
  notesQuery,
  topicAttemptsQuery,
  topicContentQuery,
  topicsQuery,
  progressQuery,
  type TopicOverview,
} from "@/lib/queries";
import { conceptLabel, percent } from "@/lib/hub";
import { useUserId } from "@/hooks/use-user";
import { useStudyTimer } from "@/hooks/use-study-timer";
import {
  BackLink,
  BookmarkButton,
  DifficultyBadge,
  EmptyState,
  ErrorBlock,
  LoadingBlock,
  PageHeader,
  Panel,
  Pill,
  StatTile,
} from "@/components/app/bits";
import { Markdown } from "@/components/app/markdown";
import { QuestionCard, type AnswerResult } from "@/components/app/question-card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

interface TopicSearch {
  tab?: string | undefined;
  level?: string | undefined;
  show?: string | undefined;
  page?: number | undefined;
}

export const Route = createFileRoute("/_authenticated/topic/$slug")({
  validateSearch: (search: Record<string, unknown>): TopicSearch => ({
    ...(typeof search["tab"] === "string" ? { tab: search["tab"] } : {}),
    ...(typeof search["level"] === "string" ? { level: search["level"] } : {}),
    ...(typeof search["show"] === "string" ? { show: search["show"] } : {}),
    ...(Number(search["page"]) > 1 ? { page: Math.floor(Number(search["page"])) } : {}),
  }),
  head: ({ params }) => {
    const name = params.slug.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
    return {
      meta: [
        { title: `${name} — Placement Hub` },
        { name: "description", content: `Notes, solved examples, practice and interview questions on ${name}.` },
        { property: "og:title", content: `${name} — Placement Hub` },
        { property: "og:description", content: `Notes, solved examples, practice and interview questions on ${name}.` },
        { property: "og:type", content: "article" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
    };
  },
  component: TopicPage,
});

const PAGE_SIZE = 10;

function TopicPage() {
  const { slug } = Route.useParams();
  const topics = useQuery(topicsQuery());
  if (topics.error) return <ErrorBlock error={topics.error} onRetry={() => void topics.refetch()} />;
  if (!topics.data) return <LoadingBlock />;
  const topic = topics.data.find((t) => t.slug === slug);
  if (!topic) {
    return (
      <EmptyState icon={SearchX} title="This topic was not found">
        <Link to="/dashboard" className="font-semibold text-primary">
          Back to the dashboard
        </Link>
      </EmptyState>
    );
  }
  return <TopicView key={topic.id} topic={topic} />;
}

function LevelFilter({ value, onChange, levels }: { value: string; onChange: (v: string) => void; levels: string[] }) {
  return (
    <div className="flex gap-1 overflow-x-auto rounded-lg border bg-card p-1" role="group" aria-label="Filter by difficulty">
      {["all", ...levels].map((l) => (
        <button
          key={l}
          type="button"
          aria-pressed={value === l}
          onClick={() => onChange(l)}
          className={cn(
            "cursor-pointer rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap text-muted-foreground capitalize",
            value === l && "bg-primary text-primary-foreground",
          )}
        >
          {l === "all" ? "All levels" : l}
        </button>
      ))}
    </div>
  );
}

function TopicView({ topic }: { topic: TopicOverview }) {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const userId = useUserId();
  const queryClient = useQueryClient();
  const content = useQuery(topicContentQuery(topic.id));
  const attempts = useQuery(topicAttemptsQuery(topic.id));
  const { data: progress } = useQuery(progressQuery());
  useStudyTimer(topic.id, topic.module_slug === "hr" ? "hr" : "topic");

  const mine = progress?.find((p) => p.topic_id === topic.id);
  // Opening a topic marks it as started, so it shows under "Recently studied".
  useEffect(() => {
    void supabase
      .from("topic_progress")
      .upsert({ user_id: userId, topic_id: topic.id, last_studied_at: new Date().toISOString() }, { onConflict: "user_id,topic_id" })
      .then(({ error }) => {
        if (!error) void queryClient.invalidateQueries({ queryKey: ["progress"] });
      });
  }, [topic.id, userId, queryClient]);

  const complete = useMutation({
    mutationFn: async (next: boolean) => {
      const { error } = await supabase.from("topic_progress").upsert(
        {
          user_id: userId,
          topic_id: topic.id,
          completed: next,
          completed_at: next ? new Date().toISOString() : null,
          last_studied_at: new Date().toISOString(),
        },
        { onConflict: "user_id,topic_id" },
      );
      if (error) throw new Error(error.message);
      return next;
    },
    onSuccess: (next) => {
      void queryClient.invalidateQueries({ queryKey: ["progress"] });
      toast.success(next ? "Topic marked as completed" : "Topic marked as not completed");
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not save your progress"),
  });

  const record = useMutation({
    mutationFn: async (input: AnswerResult & { questionId: string }) => {
      const { error } = await supabase.from("question_attempts").insert({
        user_id: userId,
        question_id: input.questionId,
        topic_id: topic.id,
        selected_index: input.selectedIndex,
        is_correct: input.isCorrect,
        seconds: input.seconds,
        context: "practice",
      });
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["topic-attempts", topic.id] });
      void queryClient.invalidateQueries({ queryKey: ["topic-stats"] });
      void queryClient.invalidateQueries({ queryKey: ["activity"] });
    },
    onError: (e) => toast.error(e instanceof Error ? `Your answer was not saved: ${e.message}` : "Your answer was not saved"),
  });

  // Latest attempt per question (attempts arrive newest first).
  const latest = useMemo(() => {
    const map = new Map<string, { selected_index: number | null; is_correct: boolean }>();
    for (const a of attempts.data ?? []) if (!map.has(a.question_id)) map.set(a.question_id, a);
    return map;
  }, [attempts.data]);

  if (content.error) return <ErrorBlock error={content.error} onRetry={() => void content.refetch()} />;
  if (!content.data) return <LoadingBlock />;
  const { concepts, examples, questions, interview } = content.data;
  const isHr = topic.module_slug === "hr";

  const tabs = [
    { id: "learn", label: "Learn", count: concepts.length, show: true },
    { id: "examples", label: "Solved examples", count: examples.length, show: examples.length > 0 },
    { id: "practice", label: "Practice", count: questions.length, show: questions.length > 0 },
    { id: "interview", label: "Interview Q&A", count: interview.length, show: interview.length > 0 },
    { id: "answer", label: "Practise your answer", count: 0, show: isHr },
    { id: "notes", label: "My notes", count: 0, show: true },
  ].filter((t) => t.show);
  const tab = tabs.some((t) => t.id === search.tab) ? (search.tab as string) : "learn";
  const level = search.level ?? "all";
  const setSearch = (patch: TopicSearch) => void navigate({ to: ".", search: (prev) => ({ ...prev, ...patch }), replace: true });

  const attemptedCount = questions.filter((q) => latest.has(q.id)).length;
  const correctCount = questions.filter((q) => latest.get(q.id)?.is_correct).length;

  const show = search.show ?? "all";
  const filteredQuestions = questions.filter((q) => {
    if (level !== "all" && q.difficulty !== level) return false;
    const a = latest.get(q.id);
    if (show === "new") return !a;
    if (show === "wrong") return !!a && !a.is_correct;
    return true;
  });
  const pageCount = Math.max(1, Math.ceil(filteredQuestions.length / PAGE_SIZE));
  const page = Math.min(search.page ?? 1, pageCount);
  const pageQuestions = filteredQuestions.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <div>
      <PageHeader
        eyebrow={`${topic.module_title} · ${topic.category_title}`}
        title={topic.title}
        description={topic.summary || undefined}
        back={
          <Link to="/learn/$module" params={{ module: topic.module_slug }}>
            <BackLink>{topic.module_title}</BackLink>
          </Link>
        }
        actions={<BookmarkButton type="topic" id={topic.id} />}
      />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Button
          variant={mine?.completed ? "secondary" : "default"}
          size="sm"
          disabled={complete.isPending}
          onClick={() => complete.mutate(!mine?.completed)}
        >
          {mine?.completed ? <CheckCircle2 className="text-success" /> : <Circle />}
          {mine?.completed ? "Completed" : "Mark as completed"}
        </Button>
        {questions.length > 0 ? (
          <Pill tone="primary">
            {attemptedCount}/{questions.length} attempted · {percent(correctCount, attemptedCount)}% correct
          </Pill>
        ) : null}
      </div>

      <div className="mb-5 flex gap-1 overflow-x-auto border-b" role="tablist" aria-label="Topic sections">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setSearch({ tab: t.id === "learn" ? undefined : t.id, page: undefined, level: undefined, show: undefined })}
            className={cn(
              "-mb-px cursor-pointer border-b-2 border-transparent px-3 py-2.5 text-sm font-semibold whitespace-nowrap text-muted-foreground hover:text-foreground",
              tab === t.id && "border-violet text-foreground",
            )}
          >
            {t.label}
            {t.count > 0 ? <span className="ml-1.5 text-xs font-medium text-muted-foreground">{t.count}</span> : null}
          </button>
        ))}
      </div>

      {tab === "learn" ? (
        <div className="space-y-4">
          {concepts.length === 0 ? (
            <EmptyState icon={BookOpen} title="Notes for this topic have not been added yet">
              You can still use the practice and interview sections, and add your own notes.
            </EmptyState>
          ) : (
            concepts.map((c) => (
              <Panel key={c.id}>
                <p className="mb-1 text-[11px] font-bold uppercase tracking-wider text-violet">{conceptLabel(c.kind)}</p>
                {c.title ? <h2 className="mb-2 text-base font-bold">{c.title}</h2> : null}
                <Markdown>{c.body}</Markdown>
              </Panel>
            ))
          )}
          {topic.sources.length > 0 ? (
            <Panel>
              <h2 className="mb-2 text-sm font-bold">Further reading</h2>
              <ul className="space-y-1.5">
                {topic.sources.map((s) => (
                  <li key={s.url}>
                    <a href={s.url} target="_blank" rel="noreferrer noopener" className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline">
                      <ExternalLink className="size-3.5 shrink-0" />
                      {s.name}
                    </a>
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-xs text-muted-foreground">
                Notes and questions here are written originally for Placement Hub; these links are references for deeper study.
              </p>
            </Panel>
          ) : null}
        </div>
      ) : null}

      {tab === "examples" ? (
        <div className="space-y-3">
          <LevelFilter value={level} onChange={(v) => setSearch({ level: v === "all" ? undefined : v })} levels={["easy", "medium", "hard"]} />
          {examples
            .filter((e) => level === "all" || e.difficulty === level)
            .map((e, i) => (
              <details key={e.id} className="group rounded-2xl border bg-card shadow-card">
                <summary className="grid cursor-pointer list-none grid-cols-[minmax(0,1fr)_auto] items-start gap-3 p-4 sm:p-5 [&::-webkit-details-marker]:hidden">
                  <div className="min-w-0">
                    <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
                      <span className="text-xs font-bold text-muted-foreground">Example {i + 1}</span>
                      <DifficultyBadge level={e.difficulty} />
                      {e.origin === "generated" ? <Pill tone="violet">Auto-generated</Pill> : null}
                    </div>
                    <Markdown className="font-medium">{e.question}</Markdown>
                    <span className="mt-2 inline-block text-xs font-semibold text-primary group-open:hidden">Show solution</span>
                  </div>
                  <ChevronDown className="mt-1 size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
                </summary>
                <div className="border-t px-4 py-4 sm:px-5">
                  <div className="mb-1 flex items-center justify-between">
                    <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Step-by-step solution</p>
                    <BookmarkButton type="solved_example" id={e.id} />
                  </div>
                  <Markdown>{e.solution}</Markdown>
                </div>
              </details>
            ))}
        </div>
      ) : null}

      {tab === "practice" ? (
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <StatTile icon={FileQuestion} label="Attempted" value={`${attemptedCount}/${questions.length}`} />
            <StatTile icon={CheckCircle2} label="Correct" value={correctCount} />
            <StatTile icon={Circle} label="Incorrect" value={attemptedCount - correctCount} />
          </div>
          <div className="flex flex-wrap gap-2">
            <LevelFilter value={level} onChange={(v) => setSearch({ level: v === "all" ? undefined : v, page: undefined })} levels={["easy", "medium", "hard"]} />
            <div className="flex gap-1 overflow-x-auto rounded-lg border bg-card p-1" role="group" aria-label="Filter by attempt">
              {[
                { id: "all", label: "All" },
                { id: "new", label: "Unattempted" },
                { id: "wrong", label: "Incorrect" },
              ].map((s) => (
                <button
                  key={s.id}
                  type="button"
                  aria-pressed={show === s.id}
                  onClick={() => setSearch({ show: s.id === "all" ? undefined : s.id, page: undefined })}
                  className={cn(
                    "cursor-pointer rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap text-muted-foreground",
                    show === s.id && "bg-primary text-primary-foreground",
                  )}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>
          {pageQuestions.length === 0 ? (
            <EmptyState icon={FileQuestion} title="No questions match these filters" />
          ) : (
            pageQuestions.map((q, i) => (
              <QuestionCard
                key={q.id}
                question={q}
                number={(page - 1) * PAGE_SIZE + i + 1}
                previous={show === "all" ? latest.get(q.id) : undefined}
                onAnswered={(r) => record.mutate({ ...r, questionId: q.id })}
              />
            ))
          )}
          {pageCount > 1 ? (
            <div className="flex items-center justify-between gap-3">
              <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => { setSearch({ page: page - 1 }); window.scrollTo({ top: 0 }); }}>
                Previous
              </Button>
              <span className="text-sm text-muted-foreground tabular-nums">
                Page {page} of {pageCount}
              </span>
              <Button variant="outline" size="sm" disabled={page >= pageCount} onClick={() => { setSearch({ page: page + 1 }); window.scrollTo({ top: 0 }); }}>
                Next
              </Button>
            </div>
          ) : null}
        </div>
      ) : null}

      {tab === "interview" ? (
        <div className="space-y-3">
          <LevelFilter value={level} onChange={(v) => setSearch({ level: v === "all" ? undefined : v })} levels={["easy", "medium", "hard"]} />
          {interview
            .filter((q) => level === "all" || q.difficulty === level)
            .map((q) => (
              <details key={q.id} className="group rounded-2xl border bg-card shadow-card">
                <summary className="grid cursor-pointer list-none grid-cols-[minmax(0,1fr)_auto] items-start gap-3 p-4 [&::-webkit-details-marker]:hidden">
                  <div className="min-w-0">
                    <div className="mb-1 flex flex-wrap items-center gap-1.5">
                      <DifficultyBadge level={q.difficulty} />
                      {q.kind !== "concept" ? <Pill tone="violet">{q.kind === "output" ? "Output prediction" : q.kind === "faq" ? "Frequently asked" : "Scenario"}</Pill> : null}
                    </div>
                    <p className="text-sm font-semibold">{q.question}</p>
                  </div>
                  <ChevronDown className="mt-1 size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
                </summary>
                <div className="border-t px-4 py-3">
                  <div className="flex justify-end">
                    <BookmarkButton type="interview_question" id={q.id} />
                  </div>
                  <Markdown>{q.answer}</Markdown>
                </div>
              </details>
            ))}
        </div>
      ) : null}

      {tab === "answer" ? <HrAnswer topicId={topic.id} /> : null}
      {tab === "notes" ? <TopicNote topicId={topic.id} topicTitle={topic.title} /> : null}
    </div>
  );
}

function TopicNote({ topicId, topicTitle }: { topicId: string; topicTitle: string }) {
  const userId = useUserId();
  const queryClient = useQueryClient();
  const { data: notes, error } = useQuery(notesQuery());
  const existing = notes?.find((n) => n.topic_id === topicId);
  const [body, setBody] = useState<string | null>(null);
  const value = body ?? existing?.body ?? "";
  const save = useMutation({
    mutationFn: async () => {
      const result = existing
        ? await supabase.from("notes").update({ body: value, updated_at: new Date().toISOString() }).eq("id", existing.id)
        : await supabase.from("notes").insert({ user_id: userId, topic_id: topicId, title: topicTitle, body: value });
      if (result.error) throw new Error(result.error.message);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["notes"] });
      toast.success("Note saved");
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not save the note"),
  });
  if (error) return <ErrorBlock error={error} />;
  return (
    <Panel>
      <h2 className="mb-1 text-sm font-bold">My notes on {topicTitle}</h2>
      <p className="mb-3 text-xs text-muted-foreground">Only you can see these. They also appear on the Notes page.</p>
      <Textarea
        value={value}
        onChange={(e) => setBody(e.target.value)}
        rows={10}
        placeholder="Write formulas you keep forgetting, mistakes you made, or your own shortcuts."
        aria-label="My notes"
      />
      <Button className="mt-3" onClick={() => save.mutate()} disabled={save.isPending || notes === undefined || value === (existing?.body ?? "")}>
        {save.isPending ? "Saving…" : "Save note"}
      </Button>
    </Panel>
  );
}

function HrAnswer({ topicId }: { topicId: string }) {
  const userId = useUserId();
  const queryClient = useQueryClient();
  const { data: answers, error } = useQuery(hrAnswersQuery());
  const [text, setText] = useState("");
  const mine = (answers ?? []).filter((a) => a.topic_id === topicId);
  const save = useMutation({
    mutationFn: async () => {
      const { error: e } = await supabase.from("hr_answers").insert({ user_id: userId, topic_id: topicId, answer: text.trim() });
      if (e) throw new Error(e.message);
    },
    onSuccess: () => {
      setText("");
      void queryClient.invalidateQueries({ queryKey: ["hr-answers"] });
      toast.success("Answer saved");
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not save your answer"),
  });
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  return (
    <div className="space-y-4">
      <Panel>
        <h2 className="mb-1 text-sm font-bold">Write your own answer</h2>
        <p className="mb-3 text-xs text-muted-foreground">
          Aim for 120–180 words, about 60–90 seconds when spoken. Then compare it with the sample answer in the Learn tab.
        </p>
        <Textarea value={text} onChange={(e) => setText(e.target.value)} rows={8} placeholder="Type your answer in your own words" aria-label="Your answer" />
        <div className="mt-3 flex items-center justify-between gap-3">
          <span className="text-xs text-muted-foreground tabular-nums">{words} words</span>
          <Button onClick={() => save.mutate()} disabled={words < 5 || save.isPending}>
            {save.isPending ? "Saving…" : "Save answer"}
          </Button>
        </div>
      </Panel>
      {error ? <ErrorBlock error={error} /> : null}
      {mine.map((a) => (
        <Panel key={a.id}>
          <p className="mb-2 text-xs font-semibold text-muted-foreground">
            {new Date(a.created_at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}
          </p>
          <p className="text-sm whitespace-pre-wrap">{a.answer}</p>
        </Panel>
      ))}
    </div>
  );
}
