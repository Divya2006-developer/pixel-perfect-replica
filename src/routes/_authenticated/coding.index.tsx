import { Link, createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, CircleDashed, Code2, Flame, Search, Target, Trophy } from "lucide-react";
import { codingProblemsQuery, submissionsQuery } from "@/lib/queries";
import { pageHead } from "@/lib/head";
import { percent } from "@/lib/hub";
import { computeStreak } from "@/lib/insights";
import { useHubData } from "@/hooks/use-hub-data";
import { DifficultyBadge, EmptyState, ErrorBlock, LoadingBlock, PageHeader, StatTile } from "@/components/app/bits";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface CodingSearch {
  q?: string;
  cat?: string;
  level?: string;
}
function clean(v: { q?: string | undefined; cat?: string | undefined; level?: string | undefined }): CodingSearch {
  return { ...(v.q ? { q: v.q } : {}), ...(v.cat ? { cat: v.cat } : {}), ...(v.level ? { level: v.level } : {}) };
}

export const Route = createFileRoute("/_authenticated/coding/")({
  validateSearch: (s: Record<string, unknown>): CodingSearch =>
    clean({
      q: typeof s["q"] === "string" ? s["q"] : undefined,
      cat: typeof s["cat"] === "string" ? s["cat"] : undefined,
      level: typeof s["level"] === "string" ? s["level"] : undefined,
    }),
  head: () => pageHead("Coding practice", "Solve coding problems in Python, Java or C++ and check them against test cases."),
  component: CodingList,
});

const LEVELS = ["basic", "easy", "medium"];
const chip = "shrink-0 rounded-full border px-3 py-1 text-xs font-semibold capitalize transition-colors";
const chipOn = "border-primary bg-primary text-primary-foreground";
const chipOff = "bg-card text-muted-foreground hover:text-foreground";

function CodingList() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const problems = useQuery(codingProblemsQuery());
  const submissions = useQuery(submissionsQuery());
  const hub = useHubData();

  if (problems.error) return <ErrorBlock error={problems.error} onRetry={() => void problems.refetch()} />;
  if (!problems.data || submissions.isLoading) return <LoadingBlock label="Loading problems" />;

  const subs = submissions.data ?? [];
  const solved = new Set(subs.filter((s) => s.status === "accepted").map((s) => s.problem_id));
  const attempted = new Set(subs.map((s) => s.problem_id));
  const accepted = subs.filter((s) => s.status === "accepted").length;
  const codingDays = (hub.activity.data ?? []).filter((d) => d.coding_solved > 0).map((d) => d.day);
  const streak = computeStreak(codingDays, hub.today);
  const categories = [...new Set(problems.data.map((p) => p.category))];
  const q = (search.q ?? "").trim().toLowerCase();
  const visible = problems.data.filter(
    (p) =>
      (!search.cat || p.category === search.cat) &&
      (!search.level || p.difficulty === search.level) &&
      (!q || `${p.title} ${p.category}`.toLowerCase().includes(q)),
  );
  const set = (patch: Partial<Record<keyof CodingSearch, string | undefined>>) =>
    void navigate({ to: ".", search: clean({ ...search, ...patch }), replace: true });

  return (
    <div>
      <PageHeader eyebrow="Module" title="Coding practice" description="Write a solution, run it on your own input, then submit it against sample and hidden test cases." />
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile icon={Trophy} label="Solved" value={`${solved.size}/${problems.data.length}`} />
        <StatTile icon={CircleDashed} label="Attempted" value={attempted.size} />
        <StatTile icon={Target} label="Accuracy" value={subs.length ? `${percent(accepted, subs.length)}%` : "—"} hint={`${accepted} of ${subs.length} submissions accepted`} />
        <StatTile icon={Flame} label="Coding streak" value={`${streak} days`} />
      </div>
      <div className="relative mb-3">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input aria-label="Search problems" placeholder="Search problems" className="pl-9" value={search.q ?? ""} onChange={(e) => set({ q: e.target.value })} />
      </div>
      <div className="mb-2 flex gap-1.5 overflow-x-auto pb-1" role="group" aria-label="Filter by category">
        <button type="button" className={cn(chip, !search.cat ? chipOn : chipOff)} onClick={() => set({ cat: undefined })}>All topics</button>
        {categories.map((c) => (
          <button key={c} type="button" className={cn(chip, "normal-case", search.cat === c ? chipOn : chipOff)} onClick={() => set({ cat: c })}>{c}</button>
        ))}
      </div>
      <div className="mb-4 flex gap-1.5 overflow-x-auto pb-1" role="group" aria-label="Filter by difficulty">
        <button type="button" className={cn(chip, !search.level ? chipOn : chipOff)} onClick={() => set({ level: undefined })}>All levels</button>
        {LEVELS.map((l) => (
          <button key={l} type="button" className={cn(chip, search.level === l ? chipOn : chipOff)} onClick={() => set({ level: l })}>{l}</button>
        ))}
      </div>
      {visible.length === 0 ? (
        <EmptyState icon={Code2} title="No problems match">Clear the search or pick another filter.</EmptyState>
      ) : (
        <ul className="divide-y overflow-hidden rounded-2xl border bg-card shadow-card">
          {visible.map((p) => (
            <li key={p.id}>
              <Link to="/coding/$slug" params={{ slug: p.slug }} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 hover:bg-accent">
                {solved.has(p.id) ? (
                  <CheckCircle2 className="size-4.5 shrink-0 text-success" aria-label="Solved" />
                ) : (
                  <CircleDashed className={cn("size-4.5 shrink-0", attempted.has(p.id) ? "text-warning" : "text-muted-foreground/50")} aria-label={attempted.has(p.id) ? "Attempted" : "Not attempted"} />
                )}
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold">{p.title}</span>
                  <span className="block truncate text-xs text-muted-foreground">{p.category}</span>
                </span>
                <DifficultyBadge level={p.difficulty} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
