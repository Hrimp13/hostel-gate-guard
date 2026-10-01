import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { FormEvent, useEffect, useState } from "react";
import { ArrowLeft, Mail, ShieldCheck } from "lucide-react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/auth")({
  validateSearch: (search: Record<string, unknown>) => ({ mode: search["mode"] === "reset" ? "reset" : undefined }),
  head: () => ({
    meta: [
      { title: "Account recovery | HPMS" },
      { name: "description", content: "Recover access to your HPMS account." },
      { property: "og:title", content: "Account recovery | HPMS" },
      { property: "og:description", content: "Recover access to your HPMS account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const { mode } = Route.useSearch();
  const [identifier, setIdentifier] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [recovering, setRecovering] = useState(false);
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");

  useEffect(() => {
    if (typeof window !== "undefined" && window.location.hash.includes("type=recovery")) setRecovering(true);
    const { data } = supabase.auth.onAuthStateChange((event) => { if (event === "PASSWORD_RECOVERY") setRecovering(true); });
    return () => data.subscription.unsubscribe();
  }, []);

  async function handleReset(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true); setMessage(""); setError("");
    let email = identifier.trim().toLowerCase();
    if (!email.includes("@")) {
      const { data } = await supabase.rpc("resolve_login_identifier", { _identifier: email });
      email = (data as { email: string }[] | null)?.[0]?.email ?? "";
    }
    if (email && !email.endsWith("@hpms.local")) {
      await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/auth` });
    }
    setLoading(false);
    setMessage("If this account has a registered email, a verification link has been sent. Open it to set a new password. If you have no email on file, ask the Chief Warden to reset it.");
  }

  async function handleNewPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (pw.length < 8) return setError("Password must be at least 8 characters.");
    if (pw !== pw2) return setError("Passwords do not match.");
    setLoading(true);
    const { error: updErr } = await supabase.auth.updateUser({ password: pw });
    setLoading(false);
    if (updErr) return setError(updErr.message);
    setMessage("Password updated. Taking you to your workspace…");
    setTimeout(() => void navigate({ to: "/dashboard" }), 1200);
  }

  const showReset = mode === "reset" && !recovering;
  return <main className="flex min-h-screen items-center justify-center bg-muted/40 px-4 py-10"><Card className="w-full max-w-md shadow-xl"><CardHeader><div className="mb-3 flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground"><ShieldCheck className="size-5" /></div><CardTitle>{recovering ? "Set a new password" : showReset ? "Recover your account" : "HPMS account"}</CardTitle><CardDescription>{recovering ? "Your email is verified. Choose a new password." : showReset ? "Enter your username or email. We will email a verification link before the password can be changed." : "Use the secure sign-in page to access your workspace."}</CardDescription></CardHeader><CardContent>
    {error && <Alert variant="destructive" className="mb-4"><AlertDescription>{error}</AlertDescription></Alert>}
    {message && <Alert className="mb-4"><AlertDescription>{message}</AlertDescription></Alert>}
    {recovering ? <form onSubmit={handleNewPassword} className="space-y-4"><div className="space-y-2"><Label htmlFor="np">New password</Label><Input id="np" type="password" value={pw} onChange={(e) => setPw(e.target.value)} required /></div><div className="space-y-2"><Label htmlFor="np2">Confirm password</Label><Input id="np2" type="password" value={pw2} onChange={(e) => setPw2(e.target.value)} required /></div><Button type="submit" className="w-full" disabled={loading}>{loading ? "Saving..." : "Save new password"}</Button></form>
    : showReset ? <form onSubmit={handleReset} className="space-y-5"><div className="space-y-2"><Label htmlFor="recovery-id">Username or email</Label><div className="relative"><Mail className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input id="recovery-id" value={identifier} onChange={(event) => setIdentifier(event.target.value)} className="pl-9" required /></div></div><Button type="submit" className="w-full" disabled={loading}>{loading ? "Sending..." : "Send verification email"}</Button><Button type="button" variant="ghost" className="w-full" onClick={() => void navigate({ to: "/" })}><ArrowLeft /> Back to sign in</Button></form>
    : <Button asChild className="w-full"><Link to="/">Go to sign in</Link></Button>}
  </CardContent></Card></main>;
}
