import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { FormEvent, useEffect, useState } from "react";
import { ArrowRight, Eye, EyeOff, KeyRound, ShieldCheck } from "lucide-react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Sign in | HPMS" },
      {
        name: "description",
        content: "Secure sign-in for the Hostel Permission Management System.",
      },
      { property: "og:title", content: "Sign in | HPMS" },
      {
        property: "og:description",
        content: "Secure sign-in for hostel permission and gate operations.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Index,
});

function Index() {
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    void supabase.auth.getSession().then(({ data }) => {
      if (active && data.session) void navigate({ to: "/dashboard", replace: true });
    });
    return () => {
      active = false;
    };
  }, [navigate]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    const raw = identifier.trim();
    let loginEmail = raw.toLowerCase();

    if (!raw.includes("@")) {
      const { data } = await supabase.rpc("resolve_login_identifier", { _identifier: raw });
      const resolved = Array.isArray(data) ? data[0]?.email : undefined;
      if (!resolved) {
        setLoading(false);
        setError("That username was not recognised. Check the details issued by your Chief Warden.");
        return;
      }
      loginEmail = resolved;
    }

    const { error: signInError } = await supabase.auth.signInWithPassword({ email: loginEmail, password });
    setLoading(false);
    if (signInError) {
      setError("The sign-in details were not accepted. Check your username and password or contact the Chief Warden.");
      return;
    }
    await navigate({ to: "/dashboard", replace: true });
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-muted/40 px-4 py-10">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_left,hsl(var(--primary)/.16),transparent_34%),radial-gradient(circle_at_bottom_right,hsl(var(--chart-2)/.12),transparent_32%)]" />
      <div className="relative grid w-full max-w-5xl overflow-hidden rounded-3xl border bg-card shadow-2xl lg:grid-cols-[1.05fr_.95fr]">
        <section className="hidden bg-primary p-10 text-primary-foreground lg:flex lg:flex-col lg:justify-between">
          <div>
            <div className="flex items-center gap-3"><div className="flex size-11 items-center justify-center rounded-xl bg-primary-foreground/15"><ShieldCheck className="size-6" /></div><div><p className="text-lg font-bold">HPMS</p><p className="text-xs uppercase tracking-[.18em] text-primary-foreground/70">Hostel operations</p></div></div>
            <div className="mt-24 max-w-md"><p className="text-sm font-medium text-primary-foreground/70">Campus movement, made accountable.</p><h1 className="mt-3 text-4xl font-semibold leading-tight tracking-tight">One secure workspace for every hostel permission.</h1><p className="mt-5 text-sm leading-6 text-primary-foreground/75">Manage requests, approvals, student safety, and gate verification from a single operational system.</p></div>
          </div>
          <p className="text-xs text-primary-foreground/60">Authorized college staff and students only.</p>
        </section>
        <section className="p-6 sm:p-10">
          <div className="mx-auto max-w-md">
            <div className="mb-9 lg:hidden"><div className="flex items-center gap-3"><div className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground"><ShieldCheck className="size-5" /></div><div><p className="font-bold">HPMS</p><p className="text-[10px] uppercase tracking-[.18em] text-muted-foreground">Hostel operations</p></div></div></div>
            <CardHeader className="px-0"><CardTitle className="text-2xl">Welcome back</CardTitle><CardDescription>Sign in with the account issued by your Chief Warden.</CardDescription></CardHeader>
            <form onSubmit={handleSubmit} className="mt-7 space-y-5">
              {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
              <div className="space-y-2"><Label htmlFor="identifier">Email or username</Label><Input id="identifier" autoComplete="username" value={identifier} onChange={(event) => setIdentifier(event.target.value)} placeholder="name@college.edu" required /></div>
              <div className="space-y-2"><div className="flex items-center justify-between"><Label htmlFor="password">Password</Label><Link to="/auth" search={{ mode: "reset" }} className="text-xs font-medium text-primary hover:underline">Forgot password?</Link></div><div className="relative"><Input id="password" type={showPassword ? "text" : "password"} autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required className="pr-10" /><Button type="button" variant="ghost" size="icon" className="absolute right-1 top-1/2 -translate-y-1/2" aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword((visible) => !visible)}>{showPassword ? <EyeOff /> : <Eye />}</Button></div></div>
              <Button type="submit" className="h-11 w-full" disabled={loading}>{loading ? "Signing in..." : "Sign in"}<ArrowRight /></Button>
            </form>
            <div className="mt-8 flex items-center gap-2 text-xs text-muted-foreground"><KeyRound className="size-3.5" /> No public registration. Accounts are issued by HPMS administrators.</div>
          </div>
        </section>
      </div>
    </main>
  );
}
