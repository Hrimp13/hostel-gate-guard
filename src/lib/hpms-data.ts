import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { photoUrl } from "@/lib/hpms";

export type ReqJson = {
  id: string;
  permission_type: "outing" | "home_going" | "others";
  destination: string;
  reason: string;
  out_at: string;
  expected_return_at: string;
  status: string;
  rejection_reason: string | null;
  risk_flag: boolean;
  created_at: string;
  approved_at: string | null;
  emergency_contact: string;
  student: {
    id: string; full_name: string; usn: string; photo_url: string | null; branch: string; year: number;
    late_count: number; mobile: string; parent_mobile: string | null; block: string | null; room: string | null;
    email?: string; floor?: number;
  };
  warden: string | null;
  chosen_warden?: string | null;
  qr: { code: string; payload: string; status: string; out_scanned_at: string | null; in_scanned_at: string | null } | null;
};

export async function rpc<T>(fn: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error } = await (supabase.rpc as unknown as (f: string, a?: Record<string, unknown>) => Promise<{ data: T; error: { message: string } | null }>)(fn, args);
  if (error) throw new Error(error.message);
  return data;
}

/** Subscribes to live HPMS changes and refreshes all cached queries. */
export function useLiveRefresh() {
  const qc = useQueryClient();
  const refresh = () => qc.invalidateQueries({ predicate: (q) => q.queryKey[0] !== "account" });
  useEffect(() => {
    const channel = supabase
      .channel("hpms-live")
      .on("postgres_changes", { event: "*", schema: "public", table: "permission_requests" }, () => void refresh())
      .on("postgres_changes", { event: "*", schema: "public", table: "qr_permissions" }, () => void refresh())
      .on("postgres_changes", { event: "*", schema: "public", table: "scan_logs" }, () => void refresh())
      .on("postgres_changes", { event: "*", schema: "public", table: "notifications" }, () => void refresh())
      .subscribe();
    const timer = setInterval(() => void refresh(), 30_000);
    return () => {
      clearInterval(timer);
      void supabase.removeChannel(channel);
    };
  }, [qc]);
}

export function usePhoto(path: string | null | undefined) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    void photoUrl(path).then((u) => active && setUrl(u));
    return () => { active = false; };
  }, [path]);
  return url;
}
