import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, Bookmark, BookmarkCheck, type LucideIcon } from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { bookmarksQuery } from "@/lib/queries";
import { useUserId } from "@/hooks/use-user";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const DIFFICULTY_STYLE: Record<string, string> = {
  basic: "bg-primary-soft text-primary",
  easy: "bg-success-soft text-success",
  medium: "bg-warning-soft text-warning",
  hard: "bg-danger-soft text-destructive",
};

export function DifficultyBadge({ level }: { level: string }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[11px] font-semibold capitalize",
        DIFFICULTY_STYLE[level] ?? "bg-muted text-muted-foreground",
      )}
    >
      {level}
    </span>
  );
}

export function Pill({ children, tone = "muted" }: { children: ReactNode; tone?: "muted" | "primary" | "violet" | "success" | "warning" }) {
  const tones = {
    muted: "bg-muted text-muted-foreground",
    primary: "bg-primary-soft text-primary",
    violet: "bg-violet-soft text-violet",
    success: "bg-success-soft text-success",
    warning: "bg-warning-soft text-warning",
  } as const;
  return (
    <span className={cn("inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold", tones[tone])}>
      {children}
    </span>
  );
}

export function Panel({ className, children }: { className?: string; children: ReactNode }) {
  return <section className={cn("rounded-2xl border bg-card p-4 shadow-card sm:p-5", className)}>{children}</section>;
}

export function PanelTitle({ icon: Icon, children, action }: { icon?: LucideIcon; children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-3 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
      <h2 className="flex min-w-0 items-center gap-2 text-sm font-bold tracking-tight">
        {Icon ? <Icon className="size-4 shrink-0 text-violet" /> : null}
        <span className="truncate">{children}</span>
      </h2>
      {action}
    </div>
  );
}

export function PageHeader({
  title,
  description,
  eyebrow,
  back,
  actions,
}: {
  title: string;
  description?: string | undefined;
  eyebrow?: string | undefined;
  back?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="mb-5 sm:mb-6">
      {back}
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
        <div className="min-w-0">
          {eyebrow ? <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-violet">{eyebrow}</p> : null}
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{title}</h1>
          {description ? <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">{description}</p> : null}
        </div>
        {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
      </div>
    </header>
  );
}

export function BackLink({ children }: { children: ReactNode }) {
  return (
    <span className="mb-3 inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground">
      <ArrowLeft className="size-3.5" />
      {children}
    </span>
  );
}

export function EmptyState({ icon: Icon, title, children }: { icon: LucideIcon; title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed bg-card/50 px-6 py-10 text-center">
      <span className="mb-3 grid size-11 place-items-center rounded-full bg-primary-soft text-primary">
        <Icon className="size-5" />
      </span>
      <p className="text-sm font-semibold">{title}</p>
      {children ? <div className="mt-1.5 max-w-sm text-sm text-muted-foreground">{children}</div> : null}
    </div>
  );
}

export function LoadingBlock({ label = "Loading" }: { label?: string }) {
  return (
    <div className="space-y-3" role="status" aria-label={label}>
      <div className="h-24 animate-pulse rounded-2xl bg-muted" />
      <div className="h-24 animate-pulse rounded-2xl bg-muted" />
      <div className="h-24 animate-pulse rounded-2xl bg-muted" />
    </div>
  );
}

export function ErrorBlock({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  return (
    <div className="rounded-2xl border border-destructive/30 bg-danger-soft p-4 text-sm">
      <p className="font-semibold text-destructive">This could not be loaded.</p>
      <p className="mt-1 text-muted-foreground">
        {error instanceof Error ? error.message : "Check your connection and try again."}
      </p>
      {onRetry ? (
        <Button variant="outline" size="sm" className="mt-3" onClick={onRetry}>
          Try again
        </Button>
      ) : null}
    </div>
  );
}

export function Meter({ value, className, tone = "primary" }: { value: number; className?: string; tone?: "primary" | "violet" | "success" | "warning" | "danger" }) {
  const tones = { primary: "bg-primary", violet: "bg-violet", success: "bg-success", warning: "bg-warning", danger: "bg-destructive" } as const;
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div
      className={cn("h-2 w-full overflow-hidden rounded-full bg-muted", className)}
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div className={cn("h-full rounded-full transition-[width] duration-500", tones[tone])} style={{ width: `${clamped}%` }} />
    </div>
  );
}

export function Ring({ value, size = 88, label }: { value: number; size?: number; label?: string }) {
  const stroke = 8;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} role="img" aria-label={`${label ?? "Progress"} ${clamped}%`}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} className="stroke-muted" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c - (clamped / 100) * c}
          className="stroke-violet transition-[stroke-dashoffset] duration-700"
        />
      </svg>
      <span className="absolute inset-0 grid place-items-center text-lg font-extrabold tabular-nums">{clamped}%</span>
    </div>
  );
}

export function StatTile({ icon: Icon, label, value, hint }: { icon: LucideIcon; label: string; value: ReactNode; hint?: string | undefined }) {
  return (
    <div className="rounded-2xl border bg-card p-4 shadow-card">
      <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
        <Icon className="size-3.5 shrink-0 text-violet" />
        <span className="truncate">{label}</span>
      </div>
      <p className="mt-1.5 text-2xl font-extrabold tabular-nums tracking-tight">{value}</p>
      {hint ? <p className="mt-0.5 truncate text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

export type BookmarkType = "topic" | "question" | "solved_example" | "interview_question" | "coding_problem";

export function BookmarkButton({ type, id, className }: { type: BookmarkType; id: string; className?: string }) {
  const userId = useUserId();
  const queryClient = useQueryClient();
  const { data: bookmarks } = useQuery(bookmarksQuery());
  const existing = bookmarks?.find((b) => b.item_type === type && b.item_id === id);
  const toggle = useMutation({
    mutationFn: async () => {
      const result = existing
        ? await supabase.from("bookmarks").delete().eq("id", existing.id)
        : await supabase.from("bookmarks").insert({ user_id: userId, item_type: type, item_id: id });
      if (result.error) throw new Error(result.error.message);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["bookmarks"] });
      toast.success(existing ? "Bookmark removed" : "Bookmarked");
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Could not update the bookmark"),
  });
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      className={cn("shrink-0", existing ? "text-violet" : "text-muted-foreground", className)}
      aria-label={existing ? "Remove bookmark" : "Add bookmark"}
      aria-pressed={!!existing}
      disabled={toggle.isPending}
      onClick={() => toggle.mutate()}
    >
      {existing ? <BookmarkCheck /> : <Bookmark />}
    </Button>
  );
}

export function TopicLink({ slug, children, className }: { slug: string; children: ReactNode; className?: string }) {
  return (
    <Link to="/topic/$slug" params={{ slug }} className={className}>
      {children}
    </Link>
  );
}
