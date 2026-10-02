import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { LogOut, Settings, ShieldAlert, ShieldCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { ROLE_LABEL, useAccount } from "@/hooks/use-account";
import { Button } from "@/components/ui/button";
import { Toaster } from "@/components/ui/sonner";
import { StudentWorkspace } from "@/components/dashboard/StudentWorkspace";
import { WardenWorkspace } from "@/components/dashboard/WardenWorkspace";
import { WatchmanWorkspace } from "@/components/dashboard/WatchmanWorkspace";
import { ChiefWardenWorkspace } from "@/components/dashboard/ChiefWardenWorkspace";
import { useLiveRefresh } from "@/lib/hpms-data";
import { SettingsDialog } from "@/components/dashboard/shared";
import { StudentPlacementDialog } from "@/components/dashboard/PlacementTools";

export const Route = createFileRoute("/dashboard")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Workspace | HPMS" },
      { name: "description", content: "Your hostel permission workspace." },
      { property: "og:title", content: "Workspace | HPMS" },
      { property: "og:description", content: "Role-based hostel permission workspace." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  beforeLoad: async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw redirect({ to: "/" });
    return { user: data.user };
  },
  component: DashboardPage,
});

function DashboardPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { data: account, isLoading, isError, refetch } = useAccount();
  useLiveRefresh();
  const [settingsOpen, setSettingsOpen] = useState(false);

  useEffect(() => {
    if (account && (account.mustChangePassword || (account.role === "student" && !account.onboardingComplete))) {
      void navigate({ to: "/onboarding", replace: true });
    }
  }, [account, navigate]);

  async function handleSignOut() {
    await supabase.auth.signOut();
    qc.clear();
    await navigate({ to: "/", replace: true });
  }

  if (isLoading) {
    return <div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">Loading your workspace…</div>;
  }
  if (isError && !account) {
    return <div className="flex min-h-screen flex-col items-center justify-center gap-3 text-sm text-muted-foreground">Could not load your account.<Button size="sm" onClick={() => void refetch()}>Try again</Button></div>;
  }
  const role = account?.role ?? null;

  return (
    <div className="min-h-screen bg-muted/40">
      <Toaster richColors />
      <header className="sticky top-0 z-10 border-b bg-background/80 backdrop-blur">
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          <div className="flex items-center gap-2 font-semibold">
            <div className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground"><ShieldCheck className="size-5" /></div>
            <div className="leading-tight"><p>HPMS</p><p className="text-[10px] uppercase tracking-widest text-muted-foreground">{role ? ROLE_LABEL[role] : "No role"}</p></div>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden text-sm text-muted-foreground sm:block">{account?.fullName}</span>
            {role && role !== "watchman" && <Button variant="ghost" size="sm" className="gap-2" onClick={() => setSettingsOpen(true)}><Settings className="size-4" /> Settings</Button>}
            <Button variant="outline" size="sm" className="gap-2" onClick={() => void handleSignOut()}><LogOut className="size-4" /> Sign out</Button>
          </div>
        </div>
      </header>
      <main className="container mx-auto p-4 md:p-8">
        {!role && (
          <div className="flex flex-col items-center py-20 text-center">
            <ShieldAlert className="mb-4 size-12 text-muted-foreground" />
            <h2 className="text-xl font-semibold">Access restricted</h2>
            <p className="mt-2 max-w-sm text-muted-foreground">Your account has no role yet. Please contact the Chief Warden.</p>
          </div>
        )}
        {role === "student" && <StudentWorkspace />}
        {role === "warden" && <WardenWorkspace />}
        {role === "watchman" && <WatchmanWorkspace />}
        {role === "chief_warden" && <ChiefWardenWorkspace />}
      </main>
      {account && (role === "chief_warden" || role === "warden") && <SettingsDialog key={account.fullName} account={account} open={settingsOpen} onOpenChange={setSettingsOpen} />}
      {role === "student" && <StudentPlacementDialog open={settingsOpen} onOpenChange={setSettingsOpen} />}
    </div>
  );
}
