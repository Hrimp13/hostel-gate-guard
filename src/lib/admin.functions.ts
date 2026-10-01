import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

type Ctx = { supabase: { rpc: (fn: "has_role", a: { _user_id: string; _role: "chief_warden" }) => PromiseLike<{ data: boolean | null }> }; userId: string };

async function requireChief(context: Ctx) {
  const { data } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "chief_warden" });
  if (!data) throw new Error("Only the Chief Warden can do this");
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

const password = z.string().min(8, "Password must be at least 8 characters").max(72).optional().or(z.literal(""));

const StaffInput = z.object({
  kind: z.enum(["warden", "watchman"]),
  id: z.string().uuid().optional(),
  full_name: z.string().trim().min(1).max(120),
  username: z.string().trim().min(2).max(40).regex(/^[a-zA-Z0-9._-]+$/, "Username may use letters, numbers, dot, dash, underscore"),
  email: z.string().trim().email().max(255),
  phone: z.string().trim().max(20).optional().default(""),
  status: z.enum(["active", "disabled"]).default("active"),
  password,
  block_ids: z.array(z.string().uuid()).max(10).optional(),
});

export const saveStaff = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => StaffInput.parse(d))
  .handler(async ({ data, context }) => {
    const admin = await requireChief(context as unknown as Ctx);
    const table = data.kind === "warden" ? "wardens" : "watchmen";
    const username = data.username.toLowerCase();
    const email = data.email.toLowerCase();
    const phone = data.phone || "0000000000";
    let userId: string | null = null;
    let staffId = data.id ?? null;

    if (staffId) {
      const { data: row, error } = await admin.from(table).select("user_id").eq("id", staffId).single();
      if (error) throw new Error(error.message);
      userId = row.user_id;
      if (userId) {
        const { error: uErr } = await admin.auth.admin.updateUserById(userId, {
          email, email_confirm: true, user_metadata: { full_name: data.full_name, username },
          ...(data.password ? { password: data.password } : {}),
          ban_duration: data.status === "disabled" ? "876000h" : "none",
        });
        if (uErr) throw new Error(uErr.message);
        if (data.password) await admin.from("profiles").update({ must_change_password: true }).eq("id", userId);
      }
      const { error: sErr } = await admin.from(table).update({ full_name: data.full_name, email, phone, status: data.status, employee_id: username }).eq("id", staffId);
      if (sErr) throw new Error(sErr.message);
    } else {
      if (!data.password) throw new Error("Set a temporary password for the new account");
      const { data: created, error } = await admin.auth.admin.createUser({ email, password: data.password, email_confirm: true, user_metadata: { full_name: data.full_name, username } });
      if (error || !created.user) throw new Error(error?.message ?? "Could not create account");
      userId = created.user.id;
      await admin.from("user_roles").insert({ user_id: userId, role: data.kind });
      const { data: row, error: sErr } = await admin.from(table).insert({ user_id: userId, full_name: data.full_name, email, phone, status: data.status, employee_id: username }).select("id").single();
      if (sErr) throw new Error(sErr.message);
      staffId = row.id;
    }
    if (userId) {
      const { error: pErr } = await admin.from("profiles").upsert({ id: userId, email, full_name: data.full_name, username, phone: data.phone || null, ...(data.id ? {} : { must_change_password: true, onboarding_complete: true }) });
      if (pErr) throw new Error(pErr.message);
    }
    if (data.kind === "warden" && data.block_ids && staffId) {
      await admin.from("warden_blocks").delete().eq("warden_id", staffId);
      if (data.block_ids.length) await admin.from("warden_blocks").insert(data.block_ids.map((b) => ({ warden_id: staffId!, block_id: b })));
    }
    await admin.from("audit_logs").insert({ actor_user_id: context.userId, action: `${data.kind}.${data.id ? "updated" : "created"}`, entity_type: data.kind, entity_id: staffId, metadata: { username, password_changed: Boolean(data.password), status: data.status } });
    return { ok: true };
  });

export const deleteStaff = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ kind: z.enum(["warden", "watchman"]), id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const admin = await requireChief(context as unknown as Ctx);
    const table = data.kind === "warden" ? "wardens" : "watchmen";
    const { data: row, error } = await admin.from(table).select("user_id").eq("id", data.id).single();
    if (error) throw new Error(error.message);
    if (data.kind === "warden") {
      await admin.from("warden_blocks").delete().eq("warden_id", data.id);
      await admin.from("students").update({ assigned_warden_id: null }).eq("assigned_warden_id", data.id);
      await admin.from("permission_requests").update({ preferred_warden_id: null }).eq("preferred_warden_id", data.id);
    } else {
      await admin.from("scan_logs").update({ watchman_id: null }).eq("watchman_id", data.id);
    }
    const { error: dErr } = await admin.from(table).delete().eq("id", data.id);
    if (dErr) throw new Error(dErr.message);
    if (row.user_id) {
      await admin.from("user_roles").delete().eq("user_id", row.user_id);
      await admin.from("profiles").delete().eq("id", row.user_id);
      await admin.auth.admin.deleteUser(row.user_id);
    }
    await admin.from("audit_logs").insert({ actor_user_id: context.userId, action: `${data.kind}.deleted`, entity_type: data.kind, entity_id: data.id, metadata: {} });
    return { ok: true };
  });

export const deleteStudent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const admin = await requireChief(context as unknown as Ctx);
    const { data: s, error } = await admin.from("students").select("user_id,usn").eq("id", data.id).single();
    if (error) throw new Error(error.message);
    const { data: reqs } = await admin.from("permission_requests").select("id").eq("student_id", data.id);
    const reqIds = (reqs ?? []).map((r) => r.id);
    if (reqIds.length) {
      const { data: qrs } = await admin.from("qr_permissions").select("id").in("request_id", reqIds);
      const qrIds = (qrs ?? []).map((q) => q.id);
      if (qrIds.length) await admin.from("scan_logs").delete().in("qr_permission_id", qrIds);
      await admin.from("qr_permissions").delete().in("request_id", reqIds);
    }
    await admin.from("misconduct_history").delete().eq("student_id", data.id);
    await admin.from("permission_requests").delete().eq("student_id", data.id);
    const { error: dErr } = await admin.from("students").delete().eq("id", data.id);
    if (dErr) throw new Error(dErr.message);
    if (s.user_id) {
      await admin.from("notifications").delete().eq("user_id", s.user_id);
      await admin.from("user_roles").delete().eq("user_id", s.user_id);
      await admin.from("profiles").delete().eq("id", s.user_id);
      await admin.auth.admin.deleteUser(s.user_id);
    }
    await admin.from("audit_logs").insert({ actor_user_id: context.userId, action: "student.deleted", entity_type: "student", entity_id: data.id, metadata: { usn: s.usn } });
    return { ok: true };
  });

export const resetStudentPassword = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid(), password: z.string().min(8).max(72) }).parse(d))
  .handler(async ({ data, context }) => {
    const admin = await requireChief(context as unknown as Ctx);
    const { data: s, error } = await admin.from("students").select("user_id").eq("id", data.id).single();
    if (error || !s.user_id) throw new Error("Student has no linked account");
    const { error: uErr } = await admin.auth.admin.updateUserById(s.user_id, { password: data.password });
    if (uErr) throw new Error(uErr.message);
    await admin.from("profiles").update({ must_change_password: true }).eq("id", s.user_id);
    await admin.from("audit_logs").insert({ actor_user_id: context.userId, action: "student.password_reset", entity_type: "student", entity_id: data.id, metadata: {} });
    return { ok: true };
  });

/** Lets a signed-in warden or chief warden update their own display name and phone. */
export const updateMySettings = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ full_name: z.string().trim().min(1).max(120), phone: z.string().trim().max(20) }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin: admin } = await import("@/integrations/supabase/client.server");
    await admin.from("profiles").update({ full_name: data.full_name, phone: data.phone || null }).eq("id", context.userId);
    await admin.from("wardens").update({ full_name: data.full_name, ...(data.phone ? { phone: data.phone } : {}) }).eq("user_id", context.userId);
    await admin.from("audit_logs").insert({ actor_user_id: context.userId, action: "settings.updated", entity_type: "profile", entity_id: context.userId, metadata: {} });
    return { ok: true };
  });
