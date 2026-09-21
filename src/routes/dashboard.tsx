import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";

import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/dashboard")({
  ssr: false,
  beforeLoad: async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) {
      throw redirect({ to: "/" });
    }
    return { user: data.user };
  },
  head: () => ({
    meta: [
      { title: "Workspace | HPMS" },
      { name: "description", content: "Your secure HPMS workspace." },
      { property: "og:title", content: "Workspace | HPMS" },
      { property: "og:description", content: "Your secure HPMS workspace." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: DashboardPage,
});

function DashboardPage() {
  const navigate = useNavigate();

  async function handleSignOut() {
    await supabase.auth.signOut();
    await navigate({ to: "/", replace: true });
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-muted/40 px-4 py-10">
      <section className="w-full max-w-xl rounded-2xl border bg-card p-8 text-center shadow-xl sm:p-10">
        <div className="mx-auto flex size-12 items-center justify-center rounded-xl bg-primary text-primary-foreground">
          <span className="text-lg font-bold">H</span>
        </div>
        <p className="mt-6 text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
          HPMS workspace
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-foreground">
          Your secure workspace is ready
        </h1>
        <p className="mx-auto mt-4 max-w-md text-sm leading-6 text-muted-foreground">
          Your account is signed in. Workspace tools will appear here based on your issued role.
        </p>
        <Button type="button" variant="outline" className="mt-8" onClick={() => void handleSignOut()}>
          Sign out
        </Button>
      </section>
    </main>
  );
}