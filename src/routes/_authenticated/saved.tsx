import { Link, createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Bookmark, NotebookPen } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { bookmarksQuery, codingProblemsQuery, notesQuery, topicsQuery } from "@/lib/queries";
import { pageHead } from "@/lib/head";
import { EmptyState, ErrorBlock, LoadingBlock, PageHeader, Panel, Pill, TopicLink } from "@/components/app/bits";

export const Route = createFileRoute("/_authenticated/saved")({
  head: () => pageHead("Saved", "Your bookmarked topics, questions and coding problems, and your personal notes."),
  component: SavedPage,
});

const KIND: Record<string, string> = {
  topic: "Topic",
  question: "Practice question",
  solved_example: "Solved example",
  interview_question: "Interview question",
  coding_problem: "Coding problem",
};

function SavedPage() {
  const bookmarks = useQuery(bookmarksQuery());
  const notes = useQuery(notesQuery());
  const topics = useQuery(topicsQuery());
  const problems = useQuery(codingProblemsQuery());
  const ids = (type: string) => (bookmarks.data ?? []).filter((b) => b.item_type === type).map((b) => b.item_id);
  const qIds = ids("question");
  const eIds = ids("solved_example");
  const iIds = ids("interview_question");
  const details = useQuery({
    queryKey: ["bookmark-details", qIds, eIds, iIds],
    enabled: bookmarks.data !== undefined,
    queryFn: async () => {
      const load = async (table: "practice_questions" | "solved_examples" | "interview_questions", list: string[]) => {
        if (list.length === 0) return [];
        const { data, error } = await supabase.from(table).select("id,question,topic_id").in("id", list);
        if (error) throw new Error(error.message);
        return data;
      };
      const all = await Promise.all([load("practice_questions", qIds), load("solved_examples", eIds), load("interview_questions", iIds)]);
      return new Map(all.flat().map((r) => [r.id, r]));
    },
  });

  const error = bookmarks.error ?? notes.error ?? topics.error;
  if (error) return <ErrorBlock error={error} />;
  if (!bookmarks.data || !notes.data || !topics.data) return <LoadingBlock label="Loading saved items" />;
  const topicById = new Map(topics.data.map((t) => [t.id, t]));
  const problemById = new Map((problems.data ?? []).map((p) => [p.id, p]));

  return (
    <div className="space-y-4">
      <PageHeader eyebrow="Saved" title="Bookmarks and notes" description="Everything you bookmarked or wrote down, in one place." />
      <Panel>
        <h2 className="mb-2 flex items-center gap-2 text-sm font-bold"><Bookmark className="size-4 text-violet" /> Bookmarks</h2>
        {bookmarks.data.length === 0 ? (
          <EmptyState icon={Bookmark} title="No bookmarks yet">Use the bookmark button on any topic, question or coding problem.</EmptyState>
        ) : (
          <ul className="divide-y">
            {bookmarks.data.map((b) => {
              const problem = b.item_type === "coding_problem" ? problemById.get(b.item_id) : undefined;
              const detail = details.data?.get(b.item_id);
              const topic = topicById.get(b.item_type === "topic" ? b.item_id : (detail?.topic_id ?? ""));
              const text = problem?.title ?? detail?.question ?? topic?.title ?? "Item no longer available";
              return (
                <li key={b.id} className="py-2.5">
                  <Pill tone="primary">{KIND[b.item_type] ?? b.item_type}</Pill>
                  {problem ? (
                    <Link to="/coding/$slug" params={{ slug: problem.slug }} className="mt-1 block text-sm font-semibold hover:text-primary">{text}</Link>
                  ) : topic ? (
                    <TopicLink slug={topic.slug} className="mt-1 block text-sm font-semibold hover:text-primary">{text}</TopicLink>
                  ) : (
                    <p className="mt-1 text-sm text-muted-foreground">{details.isLoading ? "Loading…" : text}</p>
                  )}
                  {topic && b.item_type !== "topic" ? <p className="text-xs text-muted-foreground">In {topic.title}</p> : null}
                </li>
              );
            })}
          </ul>
        )}
      </Panel>
      <Panel>
        <h2 className="mb-2 flex items-center gap-2 text-sm font-bold"><NotebookPen className="size-4 text-violet" /> Notes</h2>
        {notes.data.length === 0 ? (
          <EmptyState icon={NotebookPen} title="No notes yet">Open a topic and write in its notes box; it is saved here.</EmptyState>
        ) : (
          <ul className="divide-y">
            {notes.data.map((n) => {
              const topic = n.topic_id ? topicById.get(n.topic_id) : undefined;
              return (
                <li key={n.id} className="py-2.5">
                  {topic ? (
                    <TopicLink slug={topic.slug} className="text-sm font-semibold hover:text-primary">{topic.title}</TopicLink>
                  ) : (
                    <p className="text-sm font-semibold">{n.title || "Note"}</p>
                  )}
                  <p className="mt-0.5 line-clamp-4 text-sm break-words whitespace-pre-wrap text-muted-foreground">{n.body}</p>
                  <p className="mt-1 text-xs text-muted-foreground">Updated {new Date(n.updated_at).toLocaleDateString()}</p>
                </li>
              );
            })}
          </ul>
        )}
      </Panel>
    </div>
  );
}
