// Study recommendations computed only from the user's recorded activity. No randomness.

export interface InsightTopic {
  id: string;
  slug: string;
  title: string;
  module_slug: string;
  module_title: string;
  category_title: string;
  question_count: number;
}
export interface InsightProgress {
  topic_id: string;
  completed: boolean;
  last_studied_at: string;
}
export interface InsightStat {
  topic_id: string;
  attempted: number;
  correct: number;
  last7_attempted: number;
  last7_correct: number;
  prev7_attempted: number;
  prev7_correct: number;
  last_attempt_at: string | null;
}

export interface TopicInsight {
  topic: InsightTopic;
  accuracy: number | null;
  attempted: number;
  reason: string;
}

export interface Insights {
  weak: TopicInsight[];
  strong: TopicInsight[];
  improving: TopicInsight[];
  revision: TopicInsight[];
  notStudied: TopicInsight[];
  priorities: TopicInsight[];
}

/** Minimum answered questions before a topic is judged weak or strong. */
export const MIN_ATTEMPTS = 5;
export const WEAK_BELOW = 60;
export const STRONG_FROM = 80;
export const REVISION_AFTER_DAYS = 14;
export const IMPROVEMENT_POINTS = 10;

export function accuracy(correct: number, attempted: number): number | null {
  return attempted > 0 ? Math.round((correct / attempted) * 100) : null;
}

export function computeInsights(
  topics: InsightTopic[],
  progress: InsightProgress[],
  stats: InsightStat[],
  now: Date = new Date(),
): Insights {
  const progressBy = new Map(progress.map((p) => [p.topic_id, p]));
  const statBy = new Map(stats.map((s) => [s.topic_id, s]));
  const weak: TopicInsight[] = [];
  const strong: TopicInsight[] = [];
  const improving: TopicInsight[] = [];
  const revision: TopicInsight[] = [];
  const notStudied: TopicInsight[] = [];

  for (const topic of topics) {
    const stat = statBy.get(topic.id);
    const prog = progressBy.get(topic.id);
    const attempted = stat?.attempted ?? 0;
    const acc = stat ? accuracy(stat.correct, stat.attempted) : null;

    if (!prog && attempted === 0) {
      notStudied.push({ topic, accuracy: null, attempted: 0, reason: "Not started yet" });
      continue;
    }

    const judged = attempted >= MIN_ATTEMPTS && acc !== null;
    if (judged && acc < WEAK_BELOW) {
      weak.push({ topic, accuracy: acc, attempted, reason: `${acc}% accuracy over ${attempted} questions` });
    } else if (judged && acc >= STRONG_FROM) {
      strong.push({ topic, accuracy: acc, attempted, reason: `${acc}% accuracy over ${attempted} questions` });
    }

    if (stat && stat.last7_attempted >= 3 && stat.prev7_attempted >= 3) {
      const recent = accuracy(stat.last7_correct, stat.last7_attempted) ?? 0;
      const before = accuracy(stat.prev7_correct, stat.prev7_attempted) ?? 0;
      if (recent - before >= IMPROVEMENT_POINTS) {
        improving.push({ topic, accuracy: recent, attempted, reason: `Up from ${before}% to ${recent}% this week` });
      }
    }

    const lastTouch = Math.max(
      prog ? Date.parse(prog.last_studied_at) : 0,
      stat?.last_attempt_at ? Date.parse(stat.last_attempt_at) : 0,
    );
    const idleDays = lastTouch > 0 ? Math.floor((now.getTime() - lastTouch) / 86_400_000) : 0;
    if (idleDays >= REVISION_AFTER_DAYS) {
      revision.push({ topic, accuracy: acc, attempted, reason: `Last studied ${idleDays} days ago` });
    } else if (judged && acc >= WEAK_BELOW && acc < STRONG_FROM - 5) {
      revision.push({ topic, accuracy: acc, attempted, reason: `${acc}% accuracy — one more revision will lift it` });
    }
  }

  weak.sort((a, b) => (a.accuracy ?? 0) - (b.accuracy ?? 0) || b.attempted - a.attempted);
  strong.sort((a, b) => (b.accuracy ?? 0) - (a.accuracy ?? 0) || b.attempted - a.attempted);
  improving.sort((a, b) => (b.accuracy ?? 0) - (a.accuracy ?? 0));

  const priorities: TopicInsight[] = [];
  const seen = new Set<string>();
  const take = (items: TopicInsight[], max: number) => {
    let added = 0;
    for (const item of items) {
      if (added >= max || priorities.length >= 5) break;
      if (seen.has(item.topic.id)) continue;
      seen.add(item.topic.id);
      priorities.push(item);
      added += 1;
    }
  };
  take(weak, 2);
  take(revision, 1);
  take(notStudied, 2);
  take(weak, 5);
  take(revision, 5);
  take(notStudied, 5);

  return { weak, strong, improving, revision, notStudied, priorities };
}

/** Consecutive active days ending today (or yesterday, so an unfinished today does not break it). */
export function computeStreak(activeDays: Iterable<string>, today: string): number {
  const days = new Set(activeDays);
  const cursor = new Date(`${today}T00:00:00Z`);
  const key = () => cursor.toISOString().slice(0, 10);
  if (!days.has(key())) {
    cursor.setUTCDate(cursor.getUTCDate() - 1);
    if (!days.has(key())) return 0;
  }
  let streak = 0;
  while (days.has(key())) {
    streak += 1;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  return streak;
}
