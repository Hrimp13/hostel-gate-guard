import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { FormEvent, useState } from "react";
import { KeyRound, Loader2, UserRound } from "lucide-react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { useAccount } from "@/hooks/use-account";

export const Route = createFileRoute("/onboarding")({
  ssr: false,
  beforeLoad: async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw redirect({ to: "/" });
    return { user: data.user };
  },
  head: () => ({
    meta: [
      { title: "Complete your setup | HPMS" },
      { name: "description", content: "Set a new password and complete your hostel profile." },
      { property: "og:title", content: "Complete your setup | HPMS" },
      { property: "og:description", content: "Set a new password and complete your hostel profile." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: OnboardingPage,
});

function OnboardingPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: account, isLoading } = useAccount();

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [photo, setPhoto] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const { data: placement } = useQuery({
    queryKey: ["student-placement", account?.userId],
    enabled: account?.role === "student",
    queryFn: async () => {
      if (!account) throw new Error("Account unavailable");
      const { data, error: placementError } = await supabase
        .from("students")
        .select("year, hostel_blocks(name), rooms(room_number)")
        .eq("user_id", account.userId)
        .single();
      if (placementError) throw placementError;
      return data;
    },
  });

  if (isLoading || !account) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted/40">
        <Loader2 className="size-6 animate-spin text-primary" />
      </div>
    );
  }

  const needsPassword = account.mustChangePassword;
  const needsProfile = account.role === "student" && !account.onboardingComplete;
  if (!needsPassword && !needsProfile) {
    void navigate({ to: "/dashboard", replace: true });
    return null;
  }

  async function handlePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (password.length < 8) return setError("Use at least 8 characters for your new password.");
    if (password !== confirm) return setError("The two passwords do not match.");
    setBusy(true);
    setError("");
    const { error: updateError } = await supabase.auth.updateUser({ password });
    if (updateError) {
      setBusy(false);
      return setError("That password was not accepted. Try a longer, less common password.");
    }
    await supabase.from("profiles").update({ must_change_password: false }).eq("id", account!.userId);
    await queryClient.invalidateQueries({ queryKey: ["account"] });
    setBusy(false);
    setPassword("");
    setConfirm("");
  }

  async function handleProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!photo) return setError("Upload a clear profile photograph to continue.");
    if (!["image/jpeg", "image/png", "image/webp"].includes(photo.type) || photo.size > 5 * 1024 * 1024) return setError("Use a JPG, PNG, or WebP photograph smaller than 5 MB.");
    setBusy(true);
    setError("");
    let photoPath: string | null = null;

    if (photo) {
      const ext = photo.name.split(".").pop() ?? "jpg";
      photoPath = `${account!.userId}/profile.${ext}`;
      const { error: uploadError } = await supabase.storage
        .from("student-photos")
        .upload(photoPath, photo, { upsert: true, contentType: photo.type });
      if (uploadError) {
        setBusy(false);
        return setError("The photograph could not be uploaded. Try a smaller image.");
      }
    }

    if (photoPath) {
      const { error: photoError } = await supabase.rpc("hpms_update_my_photo", { _photo_url: photoPath });
      if (photoError) {
        setBusy(false);
        return setError("The photograph could not be linked to your profile.");
      }
    }

    await supabase
      .from("profiles")
      .update({ onboarding_complete: true, ...(photoPath ? { avatar_url: photoPath } : {}) })
      .eq("id", account!.userId);

    await queryClient.invalidateQueries();
    setBusy(false);
    await navigate({ to: "/dashboard", replace: true });
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-muted/40 px-4 py-10">
      <Card className="w-full max-w-lg rounded-2xl shadow-xl">
        <CardHeader>
          <div className="mb-3 flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            {needsPassword ? <KeyRound className="size-5" /> : <UserRound className="size-5" />}
          </div>
          <CardTitle>{needsPassword ? "Set your own password" : "Complete your profile"}</CardTitle>
          <CardDescription>
            {needsPassword
              ? "Your account was issued with a temporary password. Choose a private one to continue."
               : "Upload a clear photograph used for gate verification. Your verified hostel details are managed by the Chief Warden."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {error && (
            <Alert variant="destructive" className="mb-4">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {needsPassword ? (
            <form onSubmit={handlePassword} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="new-password">New password</Label>
                <Input id="new-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirm-password">Confirm password</Label>
                <Input id="confirm-password" type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required />
              </div>
              <Button type="submit" className="w-full" disabled={busy}>
                {busy ? "Saving..." : "Save password"}
              </Button>
            </form>
          ) : (
            <form onSubmit={handleProfile} className="space-y-4">
              <div className="grid grid-cols-3 gap-3 rounded-xl border bg-muted/40 p-4 text-sm">
                <div><p className="text-xs text-muted-foreground">Block</p><p className="font-medium">{placement?.hostel_blocks?.name ?? "—"}</p></div>
                <div><p className="text-xs text-muted-foreground">Room</p><p className="font-medium">{placement?.rooms?.room_number ?? "—"}</p></div>
                <div><p className="text-xs text-muted-foreground">Year</p><p className="font-medium">{placement?.year ?? "—"}</p></div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="photo">Profile photograph</Label>
                <Input id="photo" type="file" accept="image/jpeg,image/png,image/webp" required onChange={(e) => setPhoto(e.target.files?.[0] ?? null)} />
                 <p className="text-xs text-muted-foreground">Used on your pass and at the gate. Ask the Chief Warden to correct block, room, year, or verified contact details.</p>
              </div>
              <Button type="submit" className="w-full" disabled={busy}>
                {busy ? "Saving..." : "Finish setup"}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </main>
  );
}
