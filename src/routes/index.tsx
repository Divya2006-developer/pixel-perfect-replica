import { Navigate, createFileRoute, redirect, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { SignInButton } from "@lovable.dev/lovable-auth-js";
import { BarChart3, BrainCircuit, Calculator, Code2, Cpu, FolderGit2, Timer, Users } from "lucide-react";
import { lovable } from "@/integrations/lovable-client";
import { Button } from "@/components/ui/button";

interface HomeSearch {
  error?: string;
  error_description?: string;
}

export const Route = createFileRoute("/")({
  validateSearch: (search: Record<string, unknown>): HomeSearch => ({
    ...(typeof search["error"] === "string" ? { error: search["error"] } : {}),
    ...(typeof search["error_description"] === "string" ? { error_description: search["error_description"] } : {}),
  }),
  beforeLoad: ({ context }) => {
    if (context.session) throw redirect({ to: "/dashboard" });
  },
  head: () => ({
    meta: [
      { title: "Placement Hub — personal placement preparation" },
      {
        name: "description",
        content: "Prepare for campus placements: aptitude, technical interviews, AI, coding practice, HR questions and projects, with daily quizzes and progress reports.",
      },
      { property: "og:title", content: "Placement Hub — personal placement preparation" },
      {
        property: "og:description",
        content: "Aptitude, technical, AI, coding, HR and project guidance with daily quizzes and progress tracking.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

const features = [
  { icon: Calculator, title: "Aptitude", text: "Quantitative, verbal and logical reasoning with formula sheets and practice." },
  { icon: Cpu, title: "Technical interview", text: "OOPs, DBMS, SQL, DSA and computer networks, explained for interviews." },
  { icon: BrainCircuit, title: "Artificial intelligence", text: "ML to LLMs, RAG, fine-tuning and AI-engineer interview questions." },
  { icon: Code2, title: "Coding practice", text: "Solve problems in Python, Java or C++ and check them against test cases." },
  { icon: Users, title: "HR interview", text: "Model answers, what interviewers expect, and mock practice." },
  { icon: FolderGit2, title: "Projects and GitHub", text: "Project ideas, a build tracker and a step-by-step publishing guide." },
  { icon: Timer, title: "Daily quiz", text: "A fresh timed quiz every day with a detailed report." },
  { icon: BarChart3, title: "Progress reports", text: "Weak topics, improvement and what to study next, from your own results." },
];

function Home() {
  const router = useRouter();
  const search = Route.useSearch();
  const { data: session } = lovable.auth.useSession();
  const [signInError, setSignInError] = useState<string | null>(null);

  if (session) return <Navigate to="/dashboard" />;

  const failed = search.error !== undefined;
  const denied = search.error === "access_denied";
  return (
    <div className="min-h-dvh bg-background">
      <div className="bg-brand text-navy-foreground">
        <div className="mx-auto max-w-5xl px-5 pt-10 pb-14 sm:px-8 sm:pt-16 sm:pb-20">
          <div className="flex items-center gap-3">
            <img src="/favicon.svg" alt="" className="size-10 rounded-xl ring-1 ring-navy-foreground/20" />
            <span className="text-lg font-extrabold tracking-tight">Placement Hub</span>
          </div>
          <h1 className="mt-10 max-w-2xl text-4xl leading-[1.08] font-extrabold tracking-tight sm:text-5xl">
            Everything you need to get placed, in one personal workspace.
          </h1>
          <p className="mt-4 max-w-xl text-base text-navy-foreground/80">
            Learn, practise and measure yourself every day: aptitude, technical rounds, AI, coding, HR and projects.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <SignInButton
              client={lovable.auth}
              callbackURL="/dashboard"
              errorCallbackURL="/"
              locale="en"
              onSignedIn={() => void router.invalidate()}
              onError={(error) => setSignInError(error instanceof Error ? error.message : "Sign-in could not start. Please try again.")}
            >
              <Button size="lg" className="h-12 rounded-full bg-card px-8 text-base font-bold text-foreground hover:bg-card/90">
                Sign in to continue
              </Button>
            </SignInButton>
          </div>
          {signInError ? (
            <p className="mt-3 text-sm font-medium text-navy-foreground" role="alert">
              {signInError}
            </p>
          ) : null}
          {failed ? (
            <div className="mt-5 max-w-xl rounded-xl bg-card p-4 text-sm text-card-foreground" role="alert">
              <p className="font-semibold">Sign-in did not complete.</p>
              <p className="mt-1 text-muted-foreground">
                {search.error_description ??
                  (denied
                    ? "This workspace is private. Only the invited account can sign in."
                    : "Please start the sign-in again.")}
              </p>
            </div>
          ) : null}
        </div>
      </div>
      <div className="mx-auto -mt-8 max-w-5xl px-5 pb-16 sm:px-8">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {features.map(({ icon: Icon, title, text }) => (
            <div key={title} className="rounded-2xl border bg-card p-4 shadow-card">
              <span className="grid size-9 place-items-center rounded-lg bg-primary-soft text-primary">
                <Icon className="size-4.5" />
              </span>
              <h2 className="mt-3 text-sm font-bold">{title}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{text}</p>
            </div>
          ))}
        </div>
        <p className="mt-8 text-center text-xs text-muted-foreground">
          This is a private workspace. Sign in with the account it was set up for.
        </p>
      </div>
    </div>
  );
}
