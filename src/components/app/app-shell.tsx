import { useState, type ReactNode } from "react";
import { Link, useRouter } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { SignOutButton } from "@lovable.dev/lovable-auth-js";
import { BarChart3, Bookmark, Code2, FolderKanban, LayoutDashboard, LogOut, Search, Menu, Moon, Sun, Timer, Wifi, WifiOff, type LucideIcon } from "lucide-react";
import { lovable } from "@/integrations/lovable-client";
import { modulesQuery } from "@/lib/queries";
import { moduleIcon } from "@/lib/hub";
import { useTheme } from "@/hooks/use-theme";
import { useOnline } from "@/hooks/use-online";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

function Brand() {
  return (
    <Link to="/dashboard" className="flex items-center gap-2.5">
      <img src="/favicon.svg" alt="" className="size-9 rounded-xl" />
      <span className="leading-tight">
        <span className="block text-[15px] font-extrabold tracking-tight text-sidebar-accent-foreground">Placement Hub</span>
        <span className="block text-[11px] font-medium text-sidebar-foreground/70">Your prep, one place</span>
      </span>
    </Link>
  );
}

const itemClass =
  "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-sidebar-foreground transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground";
const activeClass = "bg-sidebar-accent text-sidebar-accent-foreground shadow-[inset_3px_0_0_var(--sidebar-primary)]";

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const { data: modules } = useQuery(modulesQuery());
  const row = (to: string, label: string, Icon: LucideIcon) => (
    <Link key={to} to={to} className={itemClass} activeProps={{ className: activeClass }} onClick={onNavigate}>
      <Icon className="size-4 shrink-0" />
      <span className="truncate">{label}</span>
    </Link>
  );
  return (
    <nav className="flex flex-col gap-0.5" aria-label="Main">
      {row("/dashboard", "Dashboard", LayoutDashboard)}
      {row("/quiz", "Daily quiz", Timer)}
      {row("/coding", "Coding practice", Code2)}
      {row("/progress", "Progress report", BarChart3)}
      {row("/projects", "Project tracker", FolderKanban)}
      {row("/saved", "Saved", Bookmark)}
      {row("/search", "Search", Search)}
      <p className="mt-4 mb-1 px-3 text-[11px] font-semibold uppercase tracking-wider text-sidebar-foreground/50">Learn</p>
      {(modules ?? []).map((m) => {
        const Icon = moduleIcon(m.icon);
        return (
          <Link
            key={m.id}
            to="/learn/$module"
            params={{ module: m.slug }}
            className={itemClass}
            activeProps={{ className: activeClass }}
            onClick={onNavigate}
          >
            <Icon className="size-4 shrink-0" />
            <span className="truncate">{m.title}</span>
          </Link>
        );
      })}
    </nav>
  );
}

function UserFooter() {
  const router = useRouter();
  const { data: session } = lovable.auth.useSession();
  const user = session?.user;
  const label = user?.name ?? user?.email ?? "Signed in";
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-xl bg-sidebar-accent/60 p-2.5">
      <div className="flex min-w-0 items-center gap-2.5">
        {user?.image ? (
          <img src={user.image} alt="" className="size-8 shrink-0 rounded-full object-cover" />
        ) : (
          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-sidebar-primary text-xs font-bold text-sidebar-primary-foreground">
            {label.slice(0, 1).toUpperCase()}
          </span>
        )}
        <span className="min-w-0">
          <span className="block truncate text-sm font-semibold text-sidebar-accent-foreground">{label}</span>
          {user?.name && user.email ? <span className="block truncate text-[11px] text-sidebar-foreground/70">{user.email}</span> : null}
        </span>
      </div>
      <SignOutButton client={lovable.auth} callbackURL="/" onSignedOut={() => void router.invalidate()}>
        <button
          type="button"
          aria-label="Sign out"
          className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-lg text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
        >
          <LogOut className="size-4" />
        </button>
      </SignOutButton>
    </div>
  );
}

function TopBar() {
  const { theme, toggle } = useTheme();
  const online = useOnline();
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-30 border-b bg-background/85 backdrop-blur-md">
      <div className="mx-auto grid h-14 max-w-6xl grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 px-3 sm:px-6">
        <div className="lg:hidden">
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" aria-label="Open menu">
                <Menu />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="flex w-72 flex-col gap-0 border-sidebar-border bg-sidebar p-0 text-sidebar-foreground">
              <SheetHeader className="p-4 text-left">
                <SheetTitle className="sr-only">Menu</SheetTitle>
                <SheetDescription className="sr-only">Navigate Placement Hub</SheetDescription>
                <Brand />
              </SheetHeader>
              <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-3">
                <NavLinks onNavigate={() => setOpen(false)} />
              </div>
              <div className="border-t border-sidebar-border p-3">
                <UserFooter />
              </div>
            </SheetContent>
          </Sheet>
        </div>
        <span className="min-w-0 truncate text-sm font-bold lg:col-span-2">Placement Hub</span>
        <div className="flex items-center gap-1">
          <span
            className={cn(
              "hidden items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold sm:inline-flex",
              online ? "bg-success-soft text-success" : "bg-warning-soft text-warning",
            )}
            role="status"
          >
            {online ? <Wifi className="size-3" /> : <WifiOff className="size-3" />}
            {online ? "Online" : "Offline"}
          </span>
          <Button asChild variant="ghost" size="icon">
            <Link to="/search" aria-label="Search">
              <Search />
            </Link>
          </Button>
          <Button variant="ghost" size="icon" onClick={toggle} aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}>
            {theme === "dark" ? <Sun /> : <Moon />}
          </Button>
        </div>
      </div>
      {!online ? (
        <p className="bg-warning-soft px-4 py-1.5 text-center text-xs font-medium text-warning" role="status">
          You are offline. Pages you opened before stay readable; saving progress, quizzes and running code need a connection.
        </p>
      ) : null}
    </header>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh bg-background">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-sidebar-border bg-sidebar lg:flex">
        <div className="p-4 pb-5">
          <Brand />
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-3">
          <NavLinks />
        </div>
        <div className="border-t border-sidebar-border p-3">
          <UserFooter />
        </div>
      </aside>
      <div className="lg:pl-64">
        <TopBar />
        <main className="mx-auto max-w-6xl px-3 pt-5 pb-12 sm:px-6 sm:pt-7">{children}</main>
      </div>
    </div>
  );
}
