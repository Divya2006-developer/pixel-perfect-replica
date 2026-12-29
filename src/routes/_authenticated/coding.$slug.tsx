import { useState, type KeyboardEvent } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { CheckCircle2, Loader2, Play, SearchX, Send, XCircle } from "lucide-react";
import { codingProblemQuery, problemSubmissionsQuery, type CodingProblem, type CodingTest } from "@/lib/queries";
import { runCode, submitCode, type SubmitResult } from "@/lib/coding.functions";
import { LANGUAGES, VERDICT_LABEL, type Language, type RunResult } from "@/lib/judge";
import { pageHead } from "@/lib/head";
import { useStudyTimer } from "@/hooks/use-study-timer";
import { BackLink, BookmarkButton, DifficultyBadge, EmptyState, ErrorBlock, LoadingBlock, PageHeader, Panel, Pill } from "@/components/app/bits";
import { Markdown } from "@/components/app/markdown";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/coding/$slug")({
  head: () => pageHead("Coding problem", "Solve this problem in Python, Java or C++."),
  component: ProblemPage,
});

const mono = "font-mono text-[13px] leading-relaxed";
const block = cn(mono, "overflow-x-auto rounded-lg bg-muted p-3 whitespace-pre-wrap break-words");

function starter(problem: CodingProblem): Record<Language, string> {
  const raw = problem.starter_code;
  const from = (key: Language): string => {
    if (raw && typeof raw === "object" && !Array.isArray(raw)) {
      const value = raw[key];
      if (typeof value === "string") return value;
    }
    return "";
  };
  return { python: from("python"), java: from("java"), cpp: from("cpp") };
}

function ProblemPage() {
  const { slug } = Route.useParams();
  const query = useQuery(codingProblemQuery(slug));
  if (query.error) return <ErrorBlock error={query.error} onRetry={() => void query.refetch()} />;
  if (query.isLoading) return <LoadingBlock label="Loading problem" />;
  if (!query.data) {
    return (
      <EmptyState icon={SearchX} title="This problem does not exist">
        <Link to="/coding" className="font-semibold text-primary">Back to all problems</Link>
      </EmptyState>
    );
  }
  return <Workspace key={query.data.problem.id} problem={query.data.problem} samples={query.data.samples} />;
}

function Section({ title, children }: { title: string; children: string }) {
  if (!children.trim()) return null;
  return (
    <div className="mt-4">
      <h2 className="mb-1 text-xs font-bold tracking-wider text-violet uppercase">{title}</h2>
      <Markdown>{children}</Markdown>
    </div>
  );
}

function Workspace({ problem, samples }: { problem: CodingProblem; samples: CodingTest[] }) {
  useStudyTimer(null, "coding");
  const queryClient = useQueryClient();
  const [language, setLanguage] = useState<Language>("python");
  const [codeBy, setCodeBy] = useState<Record<Language, string>>(() => starter(problem));
  const [input, setInput] = useState(samples[0]?.input ?? "");
  const [runResult, setRunResult] = useState<RunResult | null>(null);
  const [submitResult, setSubmitResult] = useState<SubmitResult | null>(null);
  const history = useQuery(problemSubmissionsQuery(problem.id));
  const code = codeBy[language];
  const setCode = (value: string) => setCodeBy((prev) => ({ ...prev, [language]: value }));

  const runFn = useServerFn(runCode);
  const submitFn = useServerFn(submitCode);
  const run = useMutation({
    mutationFn: () => runFn({ data: { language, code, input } }),
    onSuccess: (result) => {
      setSubmitResult(null);
      setRunResult(result);
    },
    onError: () => toast.error("Your code could not be run. Check your connection and try again."),
  });
  const submit = useMutation({
    mutationFn: () => submitFn({ data: { problemId: problem.id, language, code } }),
    onSuccess: (result) => {
      setRunResult(null);
      setSubmitResult(result);
      if (result.ok) {
        void queryClient.invalidateQueries({ queryKey: ["submissions"] });
        void queryClient.invalidateQueries({ queryKey: ["activity"] });
        if (result.status === "accepted") toast.success("Accepted — all test cases passed");
      }
    },
    onError: () => toast.error("Your code could not be submitted. Check your connection and try again."),
  });
  const busy = run.isPending || submit.isPending;
  const empty = code.trim() === "";

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key !== "Tab" || e.shiftKey) return;
    e.preventDefault();
    const el = e.currentTarget;
    const start = el.selectionStart;
    setCode(`${code.slice(0, start)}    ${code.slice(el.selectionEnd)}`);
    requestAnimationFrame(() => el.setSelectionRange(start + 4, start + 4));
  };

  return (
    <div>
      <PageHeader
        eyebrow={problem.category}
        title={problem.title}
        back={<Link to="/coding"><BackLink>All problems</BackLink></Link>}
        actions={<><DifficultyBadge level={problem.difficulty} /><BookmarkButton type="coding_problem" id={problem.id} /></>}
      />
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel>
          <Markdown>{problem.description}</Markdown>
          <Section title="Input format">{problem.input_format}</Section>
          <Section title="Output format">{problem.output_format}</Section>
          <Section title="Constraints">{problem.constraints}</Section>
          {samples.map((s, i) => (
            <div key={s.id} className="mt-4 grid gap-2 sm:grid-cols-2">
              <div>
                <h2 className="mb-1 text-xs font-bold tracking-wider text-violet uppercase">Sample input {i + 1}</h2>
                <pre className={block}>{s.input}</pre>
              </div>
              <div>
                <h2 className="mb-1 text-xs font-bold tracking-wider text-violet uppercase">Sample output {i + 1}</h2>
                <pre className={block}>{s.expected_output}</pre>
              </div>
            </div>
          ))}
          <Section title="Explanation">{problem.explanation}</Section>
          <div className="mt-4 flex flex-wrap gap-2">
            {problem.time_complexity ? <Pill tone="primary">Expected time: {problem.time_complexity}</Pill> : null}
            {problem.space_complexity ? <Pill tone="violet">Expected space: {problem.space_complexity}</Pill> : null}
          </div>
        </Panel>

        <div className="min-w-0 space-y-4">
          <Panel>
            <div className="mb-3 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
              <h2 className="text-sm font-bold">Your solution</h2>
              <Select value={language} onValueChange={(v) => setLanguage(v as Language)}>
                <SelectTrigger className="w-32" aria-label="Language"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {LANGUAGES.map((l) => <SelectItem key={l.id} value={l.id}>{l.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <Textarea
              aria-label="Code editor"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              onKeyDown={onKeyDown}
              spellCheck={false}
              autoCapitalize="off"
              autoCorrect="off"
              wrap="off"
              className={cn(mono, "min-h-80 resize-y bg-muted/50")}
            />
            <label className="mt-3 block text-xs font-semibold text-muted-foreground" htmlFor="custom-input">Custom input (used by Run)</label>
            <Textarea id="custom-input" value={input} onChange={(e) => setInput(e.target.value)} spellCheck={false} className={cn(mono, "mt-1 min-h-16")} />
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Button variant="outline" disabled={busy || empty} onClick={() => run.mutate()}>
                {run.isPending ? <Loader2 className="animate-spin" /> : <Play />} Run code
              </Button>
              <Button disabled={busy || empty} onClick={() => submit.mutate()}>
                {submit.isPending ? <Loader2 className="animate-spin" /> : <Send />} Submit
              </Button>
              {busy ? <span className="text-xs text-muted-foreground" role="status">Running in the sandbox — this can take up to a minute.</span> : null}
            </div>
          </Panel>

          {runResult ? (
            <Panel>
              <h2 className="mb-2 text-sm font-bold">
                {runResult.outcome === "ok" ? "Output" : runResult.outcome === "compile_error" ? "Compilation error" : runResult.outcome === "timeout" ? "Time limit exceeded" : runResult.outcome === "unavailable" ? "Code runner unavailable" : "Runtime error"}
              </h2>
              {runResult.outcome === "unavailable" ? <p className="text-sm text-muted-foreground">The code runner is busy or unreachable right now. Please try again in a minute.</p> : null}
              {runResult.stdout ? <pre className={block}>{runResult.stdout}</pre> : runResult.outcome === "ok" ? <p className="text-sm text-muted-foreground">Your program printed nothing.</p> : null}
              {runResult.stderr ? <pre className={cn(block, "mt-2 bg-danger-soft text-destructive")}>{runResult.stderr}</pre> : null}
            </Panel>
          ) : null}

          {submitResult ? (
            <Panel>
              {!submitResult.ok ? (
                <p className="text-sm font-medium text-warning" role="alert">{submitResult.message}</p>
              ) : (
                <>
                  <h2 className={cn("text-base font-extrabold", submitResult.status === "accepted" ? "text-success" : "text-destructive")}>
                    {VERDICT_LABEL[submitResult.status]}
                  </h2>
                  <p className="mt-0.5 text-sm text-muted-foreground">{submitResult.passed} of {submitResult.total} test cases passed</p>
                  {submitResult.compileError ? <pre className={cn(block, "mt-3 bg-danger-soft text-destructive")}>{submitResult.compileError}</pre> : null}
                  <ul className="mt-3 space-y-2">
                    {submitResult.cases.map((c, i) => (
                      <li key={i} className="rounded-lg border p-3 text-sm">
                        <p className="flex items-center gap-2 font-semibold">
                          {c.passed ? <CheckCircle2 className="size-4 text-success" /> : <XCircle className="size-4 text-destructive" />}
                          {c.sample ? "Sample" : "Hidden"} test {i + 1}: {c.passed ? "Passed" : c.outcome === "ok" ? "Wrong answer" : (VERDICT_LABEL[c.outcome] ?? "Failed")}
                        </p>
                        {c.sample && !c.passed && c.outcome !== "compile_error" ? (
                          <div className="mt-2 grid gap-2 sm:grid-cols-2">
                            <div><p className="mb-1 text-xs text-muted-foreground">Expected</p><pre className={block}>{c.expected}</pre></div>
                            <div><p className="mb-1 text-xs text-muted-foreground">Your output</p><pre className={block}>{c.actual || c.error || "(nothing)"}</pre></div>
                          </div>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </Panel>
          ) : null}

          <Panel>
            <h2 className="mb-2 text-sm font-bold">Submission history</h2>
            {!history.data || history.data.length === 0 ? (
              <p className="text-sm text-muted-foreground">No submissions yet for this problem.</p>
            ) : (
              <ul className="divide-y">
                {history.data.map((s) => (
                  <li key={s.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 py-2 text-sm">
                    <span className="min-w-0">
                      <span className={cn("block truncate font-semibold", s.status === "accepted" ? "text-success" : "text-destructive")}>{VERDICT_LABEL[s.status] ?? s.status}</span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {LANGUAGES.find((l) => l.id === s.language)?.label ?? s.language} · {s.passed}/{s.total} passed · {new Date(s.created_at).toLocaleString()}
                      </span>
                    </span>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        const lang = LANGUAGES.find((l) => l.id === s.language)?.id;
                        if (!lang) return;
                        setLanguage(lang);
                        setCodeBy((prev) => ({ ...prev, [lang]: s.code }));
                      }}
                    >
                      Load code
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      </div>
    </div>
  );
}
