// All reads of Placement Hub data. They run in the browser as the signed-in user, so
// row-level security decides what comes back. Use them only inside the signed-in layout.
import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { deviceTimeZone } from "@/lib/hub";

export type TopicOverview = {
  id: string;
  slug: string;
  title: string;
  summary: string;
  sort_order: number;
  sources: { name: string; url: string }[];
  category_id: string;
  category_slug: string;
  category_title: string;
  category_sort: number;
  module_id: string;
  module_slug: string;
  module_title: string;
  module_sort: number;
  concept_count: number;
  example_count: number;
  question_count: number;
  interview_count: number;
};
export type Module = Tables<"modules">;
export type Category = Tables<"categories">;
export type Concept = Tables<"concepts">;
export type SolvedExample = Tables<"solved_examples">;
export type PracticeQuestion = Omit<Tables<"practice_questions">, "options"> & { options: string[] };
export type InterviewQuestion = Tables<"interview_questions">;
export type CodingProblem = Tables<"coding_problems">;
export type CodingTest = Tables<"coding_tests">;
export type QuizAttempt = Tables<"quiz_attempts">;
export type Bookmark = Tables<"bookmarks">;
export type Note = Tables<"notes">;
export type UserSettings = Tables<"user_settings">;

function unwrap<T>(result: { data: T | null; error: { message: string } | null }): T {
  if (result.error) throw new Error(result.error.message);
  return result.data as T;
}

function asOptions(value: unknown): string[] {
  return Array.isArray(value) ? value.map((v) => String(v)) : [];
}
export function toQuestion(row: Tables<"practice_questions">): PracticeQuestion {
  return { ...row, options: asOptions(row.options) };
}

export const modulesQuery = () =>
  queryOptions({
    queryKey: ["modules"],
    queryFn: async () => unwrap(await supabase.from("modules").select("*").order("sort_order")),
    staleTime: 5 * 60_000,
  });

export const categoriesQuery = () =>
  queryOptions({
    queryKey: ["categories"],
    queryFn: async () => unwrap(await supabase.from("categories").select("*").order("sort_order")),
    staleTime: 5 * 60_000,
  });

export const topicsQuery = () =>
  queryOptions({
    queryKey: ["topics"],
    queryFn: async () => {
      const rows = unwrap(
        await supabase
          .from("topic_overview")
          .select("*")
          .order("module_sort")
          .order("category_sort")
          .order("sort_order")
          .order("id")
          .limit(1000),
      );
      return rows as unknown as TopicOverview[];
    },
    staleTime: 5 * 60_000,
  });

export const topicContentQuery = (topicId: string) =>
  queryOptions({
    queryKey: ["topic-content", topicId],
    queryFn: async () => {
      const [concepts, examples, questions, interview] = await Promise.all([
        supabase.from("concepts").select("*").eq("topic_id", topicId).order("sort_order"),
        supabase.from("solved_examples").select("*").eq("topic_id", topicId).order("sort_order"),
        supabase.from("practice_questions").select("*").eq("topic_id", topicId).order("sort_order").order("id"),
        supabase.from("interview_questions").select("*").eq("topic_id", topicId).order("sort_order"),
      ]);
      return {
        concepts: unwrap(concepts),
        examples: unwrap(examples),
        questions: unwrap(questions).map(toQuestion),
        interview: unwrap(interview),
      };
    },
    staleTime: 5 * 60_000,
  });

export const progressQuery = () =>
  queryOptions({
    queryKey: ["progress"],
    queryFn: async () => unwrap(await supabase.from("topic_progress").select("*").limit(1000)),
  });

export const topicStatsQuery = () =>
  queryOptions({
    queryKey: ["topic-stats"],
    queryFn: async () => unwrap(await supabase.rpc("get_topic_stats")),
  });

export const activityQuery = (days: number) =>
  queryOptions({
    queryKey: ["activity", days],
    queryFn: async () => unwrap(await supabase.rpc("get_daily_activity", { _days: days, _tz: deviceTimeZone() })),
  });

export const topicAttemptsQuery = (topicId: string) =>
  queryOptions({
    queryKey: ["topic-attempts", topicId],
    queryFn: async () =>
      unwrap(
        await supabase
          .from("question_attempts")
          .select("question_id,is_correct,selected_index,created_at")
          .eq("topic_id", topicId)
          .order("created_at", { ascending: false })
          .limit(1000),
      ),
  });

export const bookmarksQuery = () =>
  queryOptions({
    queryKey: ["bookmarks"],
    queryFn: async () =>
      unwrap(await supabase.from("bookmarks").select("*").order("created_at", { ascending: false }).limit(1000)),
  });

export const settingsQuery = () =>
  queryOptions({
    queryKey: ["settings"],
    queryFn: async (): Promise<UserSettings | null> => {
      const { data, error } = await supabase.from("user_settings").select("*").maybeSingle();
      if (error) throw new Error(error.message);
      return data;
    },
  });

export const isAdminQuery = (userId: string) =>
  queryOptions({
    queryKey: ["is-admin", userId],
    queryFn: async () => Boolean(unwrap(await supabase.rpc("has_role", { _user_id: userId, _role: "admin" }))),
    staleTime: 5 * 60_000,
  });

export const quizAttemptsQuery = () =>
  queryOptions({
    queryKey: ["quiz-attempts"],
    queryFn: async () =>
      unwrap(
        await supabase
          .from("quiz_attempts")
          .select(
            "id,track,mode,quiz_date,duration_seconds,status,total,correct,incorrect,unanswered,time_taken_seconds,started_at,submitted_at",
          )
          .order("started_at", { ascending: false })
          .limit(400),
      ),
  });

export const quizAttemptQuery = (id: string) =>
  queryOptions({
    queryKey: ["quiz-attempt", id],
    queryFn: async () => {
      const found = await supabase.from("quiz_attempts").select("*").eq("id", id).maybeSingle();
      if (found.error) throw new Error(found.error.message);
      const attempt: QuizAttempt | null = found.data;
      if (!attempt) return null;
      const rows = unwrap(await supabase.from("practice_questions").select("*").in("id", attempt.question_ids));
      const byId = new Map(rows.map((r) => [r.id, toQuestion(r)]));
      const questions = attempt.question_ids.map((qid) => byId.get(qid)).filter((q): q is PracticeQuestion => !!q);
      return { attempt, questions };
    },
  });

export const codingProblemsQuery = () =>
  queryOptions({
    queryKey: ["coding-problems"],
    queryFn: async () =>
      unwrap(
        await supabase
          .from("coding_problems")
          .select("id,slug,category,title,difficulty,sort_order")
          .order("sort_order")
          .order("id")
          .limit(1000),
      ),
    staleTime: 5 * 60_000,
  });

export const codingProblemQuery = (slug: string) =>
  queryOptions({
    queryKey: ["coding-problem", slug],
    queryFn: async () => {
      const found = await supabase.from("coding_problems").select("*").eq("slug", slug).maybeSingle();
      if (found.error) throw new Error(found.error.message);
      const problem: CodingProblem | null = found.data;
      if (!problem) return null;
      const samples = unwrap(
        await supabase.from("coding_tests").select("*").eq("problem_id", problem.id).eq("is_sample", true).order("sort_order"),
      );
      return { problem, samples };
    },
    staleTime: 5 * 60_000,
  });

export const submissionsQuery = () =>
  queryOptions({
    queryKey: ["submissions"],
    queryFn: async () =>
      unwrap(
        await supabase
          .from("code_submissions")
          .select("id,problem_id,language,status,passed,total,created_at")
          .order("created_at", { ascending: false })
          .limit(1000),
      ),
  });

export const problemSubmissionsQuery = (problemId: string) =>
  queryOptions({
    queryKey: ["submissions", problemId],
    queryFn: async () =>
      unwrap(
        await supabase
          .from("code_submissions")
          .select("*")
          .eq("problem_id", problemId)
          .order("created_at", { ascending: false })
          .limit(30),
      ),
  });

export const notesQuery = () =>
  queryOptions({
    queryKey: ["notes"],
    queryFn: async () =>
      unwrap(await supabase.from("notes").select("*").order("updated_at", { ascending: false }).limit(500)),
  });

export const goalsQuery = () =>
  queryOptions({
    queryKey: ["goals"],
    queryFn: async () =>
      unwrap(
        await supabase
          .from("goals")
          .select("*")
          .order("done")
          .order("due_date", { nullsFirst: false })
          .order("created_at")
          .limit(200),
      ),
  });

export const checklistQuery = (listKey: string) =>
  queryOptions({
    queryKey: ["checklist", listKey],
    queryFn: async () => unwrap(await supabase.from("checklist_items").select("item_key").eq("list_key", listKey)),
  });

export const projectsQuery = () =>
  queryOptions({
    queryKey: ["projects"],
    queryFn: async () => {
      const [projects, tasks] = await Promise.all([
        supabase.from("user_projects").select("*").order("updated_at", { ascending: false }).limit(200),
        supabase.from("project_tasks").select("*").order("created_at").limit(1000),
      ]);
      return { projects: unwrap(projects), tasks: unwrap(tasks) };
    },
  });

export const hrAnswersQuery = () =>
  queryOptions({
    queryKey: ["hr-answers"],
    queryFn: async () =>
      unwrap(await supabase.from("hr_answers").select("*").order("created_at", { ascending: false }).limit(200)),
  });

export const searchQuery = (q: string) =>
  queryOptions({
    queryKey: ["search", q],
    queryFn: async () => unwrap(await supabase.rpc("search_content", { _q: q })),
    enabled: q.trim().length >= 2,
  });
