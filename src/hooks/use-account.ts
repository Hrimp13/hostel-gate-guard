import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type AppRole = "chief_warden" | "warden" | "student" | "watchman";

export type Account = {
  userId: string;
  email: string;
  role: AppRole | null;
  fullName: string;
  username: string | null;
  avatarUrl: string | null;
  mustChangePassword: boolean;
  onboardingComplete: boolean;
};

export function useAccount() {
  return useQuery({
    queryKey: ["account"],
    queryFn: async (): Promise<Account | null> => {
      const { data: auth } = await supabase.auth.getUser();
      const user = auth.user;
      if (!user) return null;

      const [{ data: profile, error: pErr }, { data: roleRow, error: rErr }] = await Promise.all([
        supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
        supabase.from("user_roles").select("role").eq("user_id", user.id).maybeSingle(),
      ]);
      // Throw so React Query keeps the last good account instead of flashing "No role".
      if (pErr) throw pErr;
      if (rErr) throw rErr;

      return {
        userId: user.id,
        email: user.email ?? "",
        role: (roleRow?.role as AppRole | undefined) ?? null,
        fullName: profile?.full_name ?? user.email ?? "",
        username: profile?.username ?? null,
        avatarUrl: profile?.avatar_url ?? null,
        mustChangePassword: profile?.must_change_password ?? false,
        onboardingComplete: profile?.onboarding_complete ?? true,
      };
    },
    staleTime: 5 * 60_000,
    retry: 3,
    placeholderData: (prev) => prev,
  });
}

export const ROLE_LABEL: Record<AppRole, string> = {
  chief_warden: "Chief Warden",
  warden: "Warden",
  student: "Student",
  watchman: "Security",
};
