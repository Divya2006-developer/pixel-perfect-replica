import { useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Search, SearchX } from "lucide-react";
import { searchQuery } from "@/lib/queries";
import { pageHead } from "@/lib/head";
import { EmptyState, ErrorBlock, LoadingBlock, PageHeader, Pill, TopicLink } from "@/components/app/bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface SearchParams {
  q?: string;
}
export const Route = createFileRoute("/_authenticated/search")({
  validateSearch: (s: Record<string, unknown>): SearchParams => (typeof s["q"] === "string" && s["q"] ? { q: s["q"] } : {}),
  head: () => pageHead("Search", "Search topics, concepts, questions and coding problems."),
  component: SearchPage,
});

const KIND: Record<string, string> = { topic: "Topic", coding: "Coding problem", interview: "Interview question", concept: "Concept", question: "Practice question" };

function SearchPage() {
  const { q = "" } = Route.useSearch();
  const navigate = Route.useNavigate();
  const [text, setText] = useState(q);
  const term = q.trim();
  const results = useQuery({ ...searchQuery(term), enabled: term.length >= 2 });
  return (
    <div>
      <PageHeader eyebrow="Search" title="Find anything" description="Search topics, concepts, interview questions, practice questions and coding problems." />
      <form
        className="mb-4 grid grid-cols-[minmax(0,1fr)_auto] gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          void navigate({ to: ".", search: text.trim() ? { q: text.trim() } : {} });
        }}
      >
        <Input aria-label="Search" placeholder="For example: joins, percentage, RAG" value={text} onChange={(e) => setText(e.target.value)} autoFocus />
        <Button type="submit"><Search /> Search</Button>
      </form>
      {term.length < 2 ? (
        <EmptyState icon={Search} title="Type at least two letters">Then press Search.</EmptyState>
      ) : results.error ? (
        <ErrorBlock error={results.error} onRetry={() => void results.refetch()} />
      ) : !results.data ? (
        <LoadingBlock label="Searching" />
      ) : results.data.length === 0 ? (
        <EmptyState icon={SearchX} title={`Nothing found for "${term}"`}>Try a shorter or different word.</EmptyState>
      ) : (
        <ul className="divide-y overflow-hidden rounded-2xl border bg-card shadow-card">
          {results.data.map((r) => {
            const body = (
              <>
                <Pill tone="primary">{KIND[r.kind] ?? r.kind}</Pill>
                <span className="mt-1 block text-sm font-semibold">{r.title}</span>
                <span className="block truncate text-xs text-muted-foreground">{r.subtitle}</span>
              </>
            );
            return (
              <li key={`${r.kind}-${r.id}`}>
                {r.kind === "coding" ? (
                  <Link to="/coding/$slug" params={{ slug: r.slug }} className="block px-4 py-3 hover:bg-accent">{body}</Link>
                ) : (
                  <TopicLink slug={r.slug} className="block px-4 py-3 hover:bg-accent">{body}</TopicLink>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
