import { Link, createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, CircleDashed, FolderKanban, GitBranch, Mic, Search, SearchX, Timer } from "lucide-react";
import { categoriesQuery, modulesQuery } from "@/lib/queries";
import { accuracy } from "@/lib/insights";
import { moduleIcon, percent } from "@/lib/hub";
import { useHubData } from "@/hooks/use-hub-data";
import { EmptyState, ErrorBlock, LoadingBlock, Meter, PageHeader, Pill } from "@/components/app/bits";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface ModuleSearch {
  q?: string | undefined;
  status?: string | undefined;
  cat?: string | undefined;
}

export const Route = createFileRoute("/_authenticated/learn/$module")({
  validateSearch: (search: Record<string, unknown>): ModuleSearch => ({
    ...(typeof search["q"] === "string" && search["q"] ? { q: search["q"] } : {}),
    ...(typeof search["status"] === "string" && search["status"] ? { status: search["status"] } : {}),
    ...(typeof search["cat"] === "string" && search["cat"] ? { cat: search["cat"] } : {}),
  }),
  head: ({ params }) => {
    const name = params.module.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
    return {
      meta: [
        { title: `${name} — Placement Hub` },
        { name: "description", content: `${name} topics, notes, practice and interview questions.` },
        { property: "og:title", content: `${name} — Placement Hub` },
        { property: "og:description", content: `${name} topics, notes, practice and interview questions.` },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
    };
  },
  component: ModulePage,
});

const STATUSES = [
  { id: "all", label: "All" },
  { id: "todo", label: "Not started" },
  { id: "doing", label: "In progress" },
  { id: "done", label: "Completed" },
];

function ModulePage() {
  const { module: moduleSlug } = Route.useParams();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const hub = useHubData();
  const { data: modules } = useQuery(modulesQuery());
  const { data: categories } = useQuery(categoriesQuery());

  if (hub.error) return <ErrorBlock error={hub.error} onRetry={hub.refetch} />;
  if (hub.isLoading || !hub.topics.data || !modules || !categories) return <LoadingBlock />;

  const mod = modules.find((m) => m.slug === moduleSlug);
  if (!mod) {
    return (
      <EmptyState icon={SearchX} title="This module does not exist">
        <Link to="/dashboard" className="font-semibold text-primary">
          Back to the dashboard
        </Link>
      </EmptyState>
    );
  }
  const Icon = moduleIcon(mod.icon);
  const moduleTopics = hub.topics.data.filter((t) => t.module_slug === moduleSlug);
  const moduleCategories = categories.filter((c) => c.module_id === mod.id);
  const progressBy = new Map((hub.progress.data ?? []).map((p) => [p.topic_id, p]));
  const statBy = new Map((hub.stats.data ?? []).map((s) => [s.topic_id, s]));
  const q = (search.q ?? "").trim().toLowerCase();
  const status = search.status ?? "all";
  const activeCat = search.cat ?? "all";
  const done = moduleTopics.filter((t) => progressBy.get(t.id)?.completed).length;

  const visible = moduleTopics.filter((t) => {
    if (activeCat !== "all" && t.category_slug !== activeCat) return false;
    if (q && !`${t.title} ${t.summary} ${t.category_title}`.toLowerCase().includes(q)) return false;
    const p = progressBy.get(t.id);
    if (status === "todo") return !p;
    if (status === "doing") return !!p && !p.completed;
    if (status === "done") return !!p?.completed;
    return true;
  });

  const shortcuts =
    moduleSlug === "projects"
      ? [
          { to: "/projects", icon: FolderKanban, title: "My project tracker", text: "Plan your own project with tasks and milestones." },
          { to: "/github-tracker", icon: GitBranch, title: "GitHub publishing tracker", text: "Tick off each step until your project is live." },
        ]
      : moduleSlug === "hr"
        ? [{ to: "/hr-mock", icon: Mic, title: "HR mock interview", text: "Answer questions against the clock and compare with model answers." }]
        : [{ to: "/quiz", icon: Timer, title: "Timed quiz", text: "Test yourself with a timed quiz and a detailed report." }];

  return (
    <div>
      <PageHeader
        eyebrow="Module"
        title={mod.title}
        description={mod.description}
        actions={
          <span className="hidden size-12 place-items-center rounded-2xl bg-primary-soft text-primary sm:grid">
            <Icon className="size-6" />
          </span>
        }
      />
      <div className="mb-4 rounded-2xl border bg-card p-4 shadow-card">
        <div className="mb-2 flex items-center justify-between text-sm">
          <span className="font-semibold">Module progress</span>
          <span className="text-muted-foreground tabular-nums">
            {done} of {moduleTopics.length} topics completed
          </span>
        </div>
        <Meter value={percent(done, moduleTopics.length)} tone="violet" />
      </div>

      <div className="mb-4 grid gap-3 sm:grid-cols-2">
        {shortcuts.map((s) => (
          <Link key={s.to} to={s.to} className="group flex items-start gap-3 rounded-2xl border bg-card p-4 shadow-card hover:border-ring">
            <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-violet-soft text-violet">
              <s.icon className="size-4.5" />
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-bold group-hover:text-primary">{s.title}</span>
              <span className="block text-xs text-muted-foreground">{s.text}</span>
            </span>
          </Link>
        ))}
      </div>

      <div className="mb-3 grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search.q ?? ""}
            onChange={(e) => void navigate({ to: ".", search: (prev) => ({ ...prev, q: e.target.value || undefined }), replace: true })}
            placeholder={`Search ${mod.title.toLowerCase()} topics`}
            aria-label="Search topics"
            className="bg-card pl-9"
          />
        </div>
        <div className="flex gap-1 overflow-x-auto rounded-lg border bg-card p-1" role="group" aria-label="Filter by status">
          {STATUSES.map((s) => (
            <button
              key={s.id}
              type="button"
              aria-pressed={status === s.id}
              onClick={() => void navigate({ to: ".", search: (prev) => ({ ...prev, status: s.id === "all" ? undefined : s.id }), replace: true })}
              className={cn(
                "cursor-pointer rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap text-muted-foreground",
                status === s.id && "bg-primary text-primary-foreground",
              )}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>
      {moduleCategories.length > 1 ? (
        <div className="mb-5 flex gap-1.5 overflow-x-auto pb-1" role="group" aria-label="Filter by category">
          {[{ slug: "all", title: "All categories" }, ...moduleCategories].map((c) => (
            <button
              key={c.slug}
              type="button"
              aria-pressed={activeCat === c.slug}
              onClick={() => void navigate({ to: ".", search: (prev) => ({ ...prev, cat: c.slug === "all" ? undefined : c.slug }), replace: true })}
              className={cn(
                "cursor-pointer rounded-full border bg-card px-3 py-1.5 text-xs font-semibold whitespace-nowrap text-muted-foreground hover:border-ring",
                activeCat === c.slug && "border-primary bg-primary-soft text-primary",
              )}
            >
              {c.title}
            </button>
          ))}
        </div>
      ) : null}

      {visible.length === 0 ? (
        <EmptyState icon={SearchX} title="No topics match these filters">
          Clear the search or choose another filter.
        </EmptyState>
      ) : (
        <div className="space-y-7">
          {moduleCategories
            .filter((c) => visible.some((t) => t.category_id === c.id))
            .map((c) => {
              const list = visible.filter((t) => t.category_id === c.id);
              return (
                <section key={c.id}>
                  <div className="mb-3">
                    <h2 className="text-base font-bold">{c.title}</h2>
                    {c.description ? <p className="mt-0.5 text-sm text-muted-foreground">{c.description}</p> : null}
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                    {list.map((t) => {
                      const p = progressBy.get(t.id);
                      const s = statBy.get(t.id);
                      const acc = s ? accuracy(s.correct, s.attempted) : null;
                      return (
                        <Link
                          key={t.id}
                          to="/topic/$slug"
                          params={{ slug: t.slug }}
                          className="group flex flex-col rounded-2xl border bg-card p-4 shadow-card transition-colors hover:border-ring"
                        >
                          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
                            <h3 className="text-sm font-bold group-hover:text-primary">{t.title}</h3>
                            {p?.completed ? (
                              <CheckCircle2 className="size-4.5 shrink-0 text-success" aria-label="Completed" />
                            ) : p ? (
                              <CircleDashed className="size-4.5 shrink-0 text-warning" aria-label="In progress" />
                            ) : null}
                          </div>
                          {t.summary ? <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{t.summary}</p> : null}
                          <div className="mt-3 flex flex-wrap gap-1.5">
                            {t.example_count > 0 ? <Pill>{t.example_count} solved</Pill> : null}
                            {t.question_count > 0 ? <Pill>{t.question_count} practice</Pill> : null}
                            {t.interview_count > 0 ? <Pill>{t.interview_count} interview Q&amp;A</Pill> : null}
                            {acc !== null ? <Pill tone={acc >= 80 ? "success" : acc < 60 ? "warning" : "primary"}>{acc}% accuracy</Pill> : null}
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </section>
              );
            })}
        </div>
      )}
    </div>
  );
}
