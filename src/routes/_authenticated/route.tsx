import { Outlet, createFileRoute, redirect } from "@tanstack/react-router";
import { lovable } from "@/integrations/lovable-client";
import { AppShell } from "@/components/app/app-shell";

// Everything under this layout needs a signed-in user. Data access itself is protected
// in the database, so this guard only decides what the screen shows.
export const Route = createFileRoute("/_authenticated")({
  beforeLoad: ({ context }) => {
    if (!context.session) throw redirect({ to: "/" });
  },
  component: AuthenticatedLayout,
});

function AuthenticatedLayout() {
  const { data: session } = lovable.auth.useSession();
  if (!session) {
    return (
      <div className="grid min-h-dvh place-items-center bg-background text-sm text-muted-foreground" role="status">
        Checking your sign-in…
      </div>
    );
  }
  return (
    <AppShell>
      <Outlet />
    </AppShell>
  );
}
