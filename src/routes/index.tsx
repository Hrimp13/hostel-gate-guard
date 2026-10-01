import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { FormEvent, useEffect, useState } from "react";
import { ArrowRight, Eye, EyeOff, KeyRound, ShieldCheck } from "lucide-react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import campusAsset from "@/assets/mite-campus.jpg.asset.json";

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
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-10">
      <img src={campusAsset.url} alt="MITE college campus" className="absolute inset-0 size-full object-cover" />
      <div className="absolute inset-0 bg-foreground/55" />
      <div className="relative w-full max-w-md overflow-hidden rounded-2xl border border-primary-foreground/30 bg-card/95 shadow-2xl backdrop-blur-md">
        <section className="p-6 sm:p-10">
          <div className="mx-auto max-w-md">
            <div className="mb-8 flex items-center gap-3"><div className="flex size-11 items-center justify-center rounded-xl bg-primary text-primary-foreground"><ShieldCheck className="size-6" /></div><h1 className="text-2xl font-bold">HPMS</h1></div>
            <CardHeader className="px-0"><CardTitle className="text-2xl">Sign in</CardTitle><CardDescription>Use your issued username or email.</CardDescription></CardHeader>
            <form onSubmit={handleSubmit} className="mt-7 space-y-5">
              {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
              <div className="space-y-2"><Label htmlFor="identifier">Email or username</Label><Input id="identifier" autoComplete="username" value={identifier} onChange={(event) => setIdentifier(event.target.value)} placeholder="name@college.edu" required /></div>
              <div className="space-y-2"><div className="flex items-center justify-between"><Label htmlFor="password">Password</Label><Link to="/auth" search={{ mode: "reset" }} className="text-xs font-medium text-primary hover:underline">Forgot password?</Link></div><div className="relative"><Input id="password" type={showPassword ? "text" : "password"} autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required className="pr-10" /><Button type="button" variant="ghost" size="icon" className="absolute right-1 top-1/2 -translate-y-1/2" aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword((visible) => !visible)}>{showPassword ? <EyeOff /> : <Eye />}</Button></div></div>
              <Button type="submit" className="h-11 w-full" disabled={loading}>{loading ? "Signing in..." : "Sign in"}<ArrowRight /></Button>
            </form>
          </div>
        </section>
      </div>
    </main>
  );
}
