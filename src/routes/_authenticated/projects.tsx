import { useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Flag, FolderGit2, Github, Pencil, Plus, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { checklistQuery, projectsQuery } from "@/lib/queries";
import { pageHead } from "@/lib/head";
import { percent } from "@/lib/hub";
import { useUserId } from "@/hooks/use-user";
import { EmptyState, ErrorBlock, LoadingBlock, Meter, PageHeader, Panel, Pill } from "@/components/app/bits";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export const Route = createFileRoute("/_authenticated/projects")({
  head: () => pageHead("Project tracker", "Track your own projects, tasks and milestones, and follow the GitHub publishing checklist."),
  component: ProjectsPage,
});

type Project = Tables<"user_projects">;
type Task = Tables<"project_tasks">;
const FIELDS = [
  { key: "description", label: "Description" },
  { key: "objectives", label: "Objectives" },
  { key: "tech_stack", label: "Technology stack" },
  { key: "dataset_links", label: "Dataset links" },
  { key: "paper_references", label: "Research paper references" },
  { key: "implementation_notes", label: "Implementation notes" },
] as const;
type FieldKey = (typeof FIELDS)[number]["key"];
type Draft = { title: string } & Record<FieldKey, string>;
const EMPTY: Draft = { title: "", description: "", objectives: "", tech_stack: "", dataset_links: "", paper_references: "", implementation_notes: "" };

const GITHUB_LIST = "github-publish";
const GITHUB_STEPS: { key: string; title: string; detail: string }[] = [
  { key: "account", title: "Create a GitHub account", detail: "Sign up at github.com with a professional username and verify your email." },
  { key: "install", title: "Install Git", detail: "Download Git from git-scm.com, install it, then check with: git --version" },
  { key: "config", title: "Configure Git", detail: 'git config --global user.name "Your Name" and git config --global user.email "you@example.com"' },
  { key: "repo", title: "Create a repository", detail: "On GitHub choose New repository, give it a clear name and keep it public for recruiters." },
  { key: "init", title: "Start Git in your project folder", detail: "Open a terminal in the project folder and run: git init" },
  { key: "gitignore", title: "Add a .gitignore", detail: "List files Git should skip: virtual environments, __pycache__, .env files, large datasets and model weights." },
  { key: "requirements", title: "Add requirements.txt", detail: "Record your Python packages with: pip freeze > requirements.txt" },
  { key: "readme", title: "Write the README", detail: "Explain the problem, your approach, how to run it, results with screenshots, and future work." },
  { key: "add", title: "Stage your files", detail: "git add . (then git status to see what will be saved)" },
  { key: "commit", title: "Commit", detail: 'git commit -m "Initial commit" — write messages that say what changed.' },
  { key: "push", title: "Push to GitHub", detail: "git remote add origin <repository URL>, git branch -M main, then git push -u origin main" },
  { key: "branch", title: "Use branches for new work", detail: "git checkout -b feature-name, commit there, push it and merge with a pull request." },
  { key: "versions", title: "Manage versions", detail: "Commit small and often; tag stable points with git tag v1.0 and git push --tags." },
  { key: "about", title: "Write a professional description", detail: "Fill in the repository About box with one clear sentence, topics and a demo link." },
  { key: "check", title: "Final check", detail: "Clone the repository into a fresh folder and follow your own README to confirm it runs." },
];

function ProjectsPage() {
  const userId = useUserId();
  const queryClient = useQueryClient();
  const query = useQuery(projectsQuery());
  const checklist = useQuery(checklistQuery(GITHUB_LIST));
  const [editing, setEditing] = useState<Project | "new" | null>(null);
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const refresh = () => void queryClient.invalidateQueries({ queryKey: ["projects"] });
  const fail = (error: unknown) => toast.error(error instanceof Error ? error.message : "That could not be saved");
  const check = (result: { error: { message: string } | null }) => {
    if (result.error) throw new Error(result.error.message);
  };

  const save = useMutation({
    mutationFn: async () => {
      const values = { ...draft, title: draft.title.trim() };
      check(
        editing && editing !== "new"
          ? await supabase.from("user_projects").update({ ...values, updated_at: new Date().toISOString() }).eq("id", editing.id)
          : await supabase.from("user_projects").insert({ ...values, user_id: userId }),
      );
    },
    onSuccess: () => {
      refresh();
      setEditing(null);
      toast.success("Project saved");
    },
    onError: fail,
  });
  const removeProject = useMutation({
    mutationFn: async (id: string) => {
      check(await supabase.from("project_tasks").delete().eq("project_id", id));
      check(await supabase.from("user_projects").delete().eq("id", id));
    },
    onSuccess: refresh,
    onError: fail,
  });
  const addTask = useMutation({
    mutationFn: async (v: { projectId: string; title: string; milestone: boolean }) =>
      check(await supabase.from("project_tasks").insert({ project_id: v.projectId, user_id: userId, title: v.title, is_milestone: v.milestone })),
    onSuccess: refresh,
    onError: fail,
  });
  const toggleTask = useMutation({
    mutationFn: async (t: Task) => check(await supabase.from("project_tasks").update({ done: !t.done }).eq("id", t.id)),
    onSuccess: refresh,
    onError: fail,
  });
  const removeTask = useMutation({
    mutationFn: async (id: string) => check(await supabase.from("project_tasks").delete().eq("id", id)),
    onSuccess: refresh,
    onError: fail,
  });
  const doneKeys = new Set((checklist.data ?? []).map((c) => c.item_key));
  const toggleStep = useMutation({
    mutationFn: async (key: string) =>
      check(
        doneKeys.has(key)
          ? await supabase.from("checklist_items").delete().eq("user_id", userId).eq("list_key", GITHUB_LIST).eq("item_key", key)
          : await supabase.from("checklist_items").insert({ user_id: userId, list_key: GITHUB_LIST, item_key: key }),
      ),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["checklist", GITHUB_LIST] }),
    onError: fail,
  });

  if (query.error) return <ErrorBlock error={query.error} onRetry={() => void query.refetch()} />;
  if (!query.data) return <LoadingBlock label="Loading your projects" />;
  const { projects, tasks } = query.data;
  const open = (p: Project | "new") => {
    setDraft(p === "new" ? EMPTY : { title: p.title, description: p.description, objectives: p.objectives, tech_stack: p.tech_stack, dataset_links: p.dataset_links, paper_references: p.paper_references, implementation_notes: p.implementation_notes });
    setEditing(p);
  };
  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (draft.title.trim()) save.mutate();
  };
  const stepsDone = GITHUB_STEPS.filter((s) => doneKeys.has(s.key)).length;

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Projects"
        title="Project tracker"
        description="Plan your own project, break it into tasks and milestones, and publish it on GitHub step by step."
        actions={<Button onClick={() => open("new")}><Plus /> New project</Button>}
      />
      {projects.length === 0 ? (
        <EmptyState icon={FolderGit2} title="No projects yet">Create your first project to start tracking tasks and milestones.</EmptyState>
      ) : (
        projects.map((p) => {
          const mine = tasks.filter((t) => t.project_id === p.id);
          const done = mine.filter((t) => t.done).length;
          return (
            <Panel key={p.id}>
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
                <div className="min-w-0">
                  <h2 className="truncate text-base font-bold">{p.title}</h2>
                  {p.description ? <p className="mt-0.5 text-sm text-muted-foreground">{p.description}</p> : null}
                </div>
                <div className="flex shrink-0 gap-1">
                  <Button variant="ghost" size="icon-sm" aria-label={`Edit ${p.title}`} onClick={() => open(p)}><Pencil /></Button>
                  <Button variant="ghost" size="icon-sm" aria-label={`Delete ${p.title}`} onClick={() => { if (window.confirm(`Delete "${p.title}" and its tasks?`)) removeProject.mutate(p.id); }}><Trash2 /></Button>
                </div>
              </div>
              <div className="mt-3 mb-1 flex items-center justify-between text-xs text-muted-foreground">
                <span>{done} of {mine.length} tasks done</span>
                <span className="font-semibold tabular-nums">{percent(done, mine.length)}%</span>
              </div>
              <Meter value={percent(done, mine.length)} tone="violet" />
              <dl className="mt-3 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
                {FIELDS.filter((f) => f.key !== "description" && p[f.key]).map((f) => (
                  <div key={f.key} className="min-w-0">
                    <dt className="text-xs font-semibold text-muted-foreground">{f.label}</dt>
                    <dd className="break-words whitespace-pre-wrap">{p[f.key]}</dd>
                  </div>
                ))}
              </dl>
              <ul className="mt-3 divide-y border-t">
                {mine.map((t) => (
                  <li key={t.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2.5 py-2 text-sm">
                    <Checkbox checked={t.done} onCheckedChange={() => toggleTask.mutate(t)} aria-label={`Mark ${t.title} done`} />
                    <span className={t.done ? "min-w-0 text-muted-foreground line-through" : "min-w-0"}>
                      {t.title} {t.is_milestone ? <Pill tone="violet"><Flag className="mr-1 inline size-3" />Milestone</Pill> : null}
                    </span>
                    <Button variant="ghost" size="icon-sm" aria-label={`Delete task ${t.title}`} onClick={() => removeTask.mutate(t.id)}><Trash2 /></Button>
                  </li>
                ))}
              </ul>
              <TaskForm onAdd={(title, milestone) => addTask.mutate({ projectId: p.id, title, milestone })} />
            </Panel>
          );
        })
      )}

      <Panel>
        <h2 className="flex items-center gap-2 text-base font-bold"><Github className="size-4 text-violet" /> GitHub publishing checklist</h2>
        <div className="mt-2 mb-1 flex items-center justify-between text-xs text-muted-foreground">
          <span>{stepsDone} of {GITHUB_STEPS.length} steps done</span>
          <span className="font-semibold tabular-nums">{percent(stepsDone, GITHUB_STEPS.length)}%</span>
        </div>
        <Meter value={percent(stepsDone, GITHUB_STEPS.length)} tone="success" />
        <ol className="mt-3 divide-y">
          {GITHUB_STEPS.map((s, i) => (
            <li key={s.key} className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 py-2.5">
              <Checkbox className="mt-0.5" checked={doneKeys.has(s.key)} onCheckedChange={() => toggleStep.mutate(s.key)} aria-label={`Mark step ${i + 1} done`} />
              <div className="min-w-0">
                <p className="text-sm font-semibold">{i + 1}. {s.title}</p>
                <p className="text-sm break-words text-muted-foreground">{s.detail}</p>
              </div>
            </li>
          ))}
        </ol>
      </Panel>

      <Dialog open={editing !== null} onOpenChange={(o) => { if (!o) setEditing(null); }}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing === "new" ? "New project" : "Edit project"}</DialogTitle>
            <DialogDescription>Only the title is required. You can fill in the rest as the project grows.</DialogDescription>
          </DialogHeader>
          <form onSubmit={onSubmit} className="space-y-3">
            <div>
              <Label htmlFor="p-title">Project title</Label>
              <Input id="p-title" required maxLength={150} value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
            </div>
            {FIELDS.map((f) => (
              <div key={f.key}>
                <Label htmlFor={`p-${f.key}`}>{f.label}</Label>
                <Textarea id={`p-${f.key}`} rows={2} maxLength={4000} value={draft[f.key]} onChange={(e) => setDraft({ ...draft, [f.key]: e.target.value })} />
              </div>
            ))}
            <DialogFooter>
              <Button type="submit" disabled={save.isPending || !draft.title.trim()}>Save project</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function TaskForm({ onAdd }: { onAdd: (title: string, milestone: boolean) => void }) {
  const [title, setTitle] = useState("");
  const [milestone, setMilestone] = useState(false);
  return (
    <form
      className="mt-2 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (!title.trim()) return;
        onAdd(title.trim(), milestone);
        setTitle("");
        setMilestone(false);
      }}
    >
      <Input aria-label="New task" placeholder="Add a task" maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} />
      <Button type="submit" variant="outline" disabled={!title.trim()}><Plus /> Add</Button>
      <label className="col-span-2 flex items-center gap-2 text-xs text-muted-foreground">
        <Checkbox checked={milestone} onCheckedChange={(v) => setMilestone(v === true)} /> This is a milestone
      </label>
    </form>
  );
}
