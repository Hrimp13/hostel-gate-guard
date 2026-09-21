import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { useRole } from "@/hooks/use-role";
import { Button } from "@/components/ui/button";
import { StudentWorkspace } from "@/components/dashboard/StudentWorkspace";
import { WardenWorkspace } from "@/components/dashboard/WardenWorkspace";
import { LogOut, ShieldAlert } from "lucide-react";

export const Route = createFileRoute("/dashboard")({
  ssr: false,
  beforeLoad: async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) {
      throw redirect({ to: "/" });
    }
    return { user: data.user };
  },
  component: DashboardPage,
});

function DashboardPage() {
  const navigate = useNavigate();
  const { data: role, isLoading, error } = useRole();

  async function handleSignOut() {
    await supabase.auth.signOut();
    await navigate({ to: "/", replace: true });
  }

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted/40">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-sm text-muted-foreground">Loading your workspace...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-muted/40">
      <header className="sticky top-0 z-10 border-b bg-background/95 backdrop-blur">
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          <div className="flex items-center gap-2 font-bold text-primary">
            <div className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              H
            </div>
            <span>HPMS Workspace</span>
          </div>
          <div className="flex items-center gap-4">
            <span className="hidden text-xs font-medium uppercase tracking-wider text-muted-foreground md:block">
              Role: {role || "No role assigned"}
            </span>
            <Button variant="ghost" size="icon" onClick={() => void handleSignOut()}>
              <LogOut className="size-5" />
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto p-4 md:p-8">
        {!role && !isLoading && (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <ShieldAlert className="size-12 text-muted-foreground mb-4" />
            <h2 className="text-xl font-semibold">Access Restricted</h2>
            <p className="text-muted-foreground max-w-sm mt-2">
              Your account hasn't been assigned a role yet. Please contact the Chief Warden to gain access to workspace tools.
            </p>
          </div>
        )}

        {role === "student" && <StudentWorkspace />}
        {role === "warden" && <WardenWorkspace />}
        {(role === "chief_warden" || role === "watchman") && (
          <div className="rounded-xl border border-dashed p-20 text-center">
            <h2 className="text-lg font-medium">Workspace for {role} is under construction</h2>
            <p className="text-sm text-muted-foreground mt-1">
              The layout and logic for this role are being finalized.
            </p>
          </div>
        )}
      </main>
    </div>
  );
}
