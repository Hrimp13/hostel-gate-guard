import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { FormEvent, useState } from "react";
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
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleReset(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setMessage("");
    setError("");
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), { redirectTo: `${window.location.origin}/auth` });
    setLoading(false);
    if (resetError) setError("We could not start account recovery. Check the email and try again.");
    else setMessage("If an account matches that email, recovery instructions will be sent shortly.");
  }

  return <main className="flex min-h-screen items-center justify-center bg-muted/40 px-4 py-10"><Card className="w-full max-w-md shadow-xl"><CardHeader><div className="mb-3 flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground"><ShieldCheck className="size-5" /></div><CardTitle>{mode === "reset" ? "Recover your account" : "HPMS account"}</CardTitle><CardDescription>{mode === "reset" ? "Enter your issued account email to receive recovery instructions." : "Use the secure sign-in page to access your workspace."}</CardDescription></CardHeader><CardContent>{mode === "reset" ? <form onSubmit={handleReset} className="space-y-5">{error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}{message && <Alert><AlertDescription>{message}</AlertDescription></Alert>}<div className="space-y-2"><Label htmlFor="recovery-email">Account email</Label><div className="relative"><Mail className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input id="recovery-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} className="pl-9" required /></div></div><Button type="submit" className="w-full" disabled={loading}>{loading ? "Sending..." : "Send recovery email"}</Button><Button type="button" variant="ghost" className="w-full" onClick={() => void navigate({ to: "/" })}><ArrowLeft /> Back to sign in</Button></form> : <Button asChild className="w-full"><Link to="/">Go to sign in</Link></Button>}</CardContent></Card></main>;
}