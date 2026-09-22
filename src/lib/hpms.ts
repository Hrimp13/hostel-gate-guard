import { supabase } from "@/integrations/supabase/client";

export function permissionCode() {
  const stamp = Date.now().toString(36).toUpperCase();
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `HPMS-${stamp}-${rand}`;
}

export function qrPayload(code: string) {
  return `hpms://permission/${code}`;
}

export function codeFromPayload(raw: string) {
  const trimmed = raw.trim();
  return trimmed.startsWith("hpms://permission/") ? trimmed.replace("hpms://permission/", "") : trimmed;
}

export function formatDateTime(value?: string | null) {
  if (!value) return "—";
  return new Date(value).toLocaleString(undefined, {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export const STATUS_LABEL: Record<string, string> = {
  pending: "Pending",
  approved: "Approved",
  rejected: "Rejected",
  cancelled: "Cancelled by parent",
  outside: "Outside campus",
  completed: "Completed",
  late_return: "Late return",
};

export const TYPE_LABEL: Record<string, string> = {
  outing: "Outing",
  home_going: "Home going",
  others: "Other",
};

export async function notify(userId: string, title: string, message: string, type = "info") {
  await supabase.from("notifications").insert({ user_id: userId, title, message, notification_type: type });
}

export async function audit(actorUserId: string, action: string, entityType: string, entityId: string, metadata: Record<string, unknown> = {}) {
  await supabase.from("audit_logs").insert({
    actor_user_id: actorUserId,
    action,
    entity_type: entityType,
    entity_id: entityId,
    metadata: metadata as never,
  });
}

export async function photoUrl(path: string | null | undefined) {
  if (!path) return null;
  if (path.startsWith("http")) return path;
  const { data } = await supabase.storage.from("student-photos").createSignedUrl(path, 60 * 60);
  return data?.signedUrl ?? null;
}
