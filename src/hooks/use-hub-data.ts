import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { activityQuery, progressQuery, topicStatsQuery, topicsQuery } from "@/lib/queries";
import { computeInsights, computeStreak } from "@/lib/insights";
import { localDay } from "@/lib/hub";

/** The shared picture of the learner: topics, their progress, per-topic accuracy and daily activity. */
export function useHubData(activityDays = 60) {
  const topics = useQuery(topicsQuery());
  const progress = useQuery(progressQuery());
  const stats = useQuery(topicStatsQuery());
  const activity = useQuery(activityQuery(activityDays));

  const insights = useMemo(
    () => (topics.data && progress.data && stats.data ? computeInsights(topics.data, progress.data, stats.data) : null),
    [topics.data, progress.data, stats.data],
  );
  const today = localDay();
  const activeDays = useMemo(
    () => (activity.data ?? []).filter((d) => d.attempted > 0 || d.study_seconds > 0 || d.coding_solved > 0).map((d) => d.day),
    [activity.data],
  );
  const streak = useMemo(() => computeStreak(activeDays, today), [activeDays, today]);
  const todayRow = activity.data?.find((d) => d.day === today);

  return {
    topics,
    progress,
    stats,
    activity,
    insights,
    streak,
    today,
    todayRow,
    isLoading: topics.isLoading || progress.isLoading || stats.isLoading || activity.isLoading,
    error: topics.error ?? progress.error ?? stats.error ?? activity.error,
    refetch: () => {
      void topics.refetch();
      void progress.refetch();
      void stats.refetch();
      void activity.refetch();
    },
  };
}
