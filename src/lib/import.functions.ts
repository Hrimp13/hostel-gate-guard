import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const Row = z.record(z.string(), z.union([z.string(), z.number(), z.null()]).optional());
const Input = z.object({
  students: z.array(Row).max(2000),
  wardens: z.array(Row).max(200),
  security: z.array(Row).max(200),
});

type Credential = { role: string; name: string; username: string; email: string; password: string; status: string };

function val(row: Record<string, unknown>, ...keys: string[]) {
  for (const k of Object.keys(row)) {
    const norm = k.toLowerCase().replace(/[^a-z]/g, "");
    if (keys.some((key) => key.toLowerCase().replace(/[^a-z]/g, "") === norm)) {
      const v = row[k];
      return v == null ? "" : String(v).trim();
    }
  }
  return "";
}

function tempPassword() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  return "HPMS@" + Array.from(bytes, (b) => chars[b % chars.length]).join("");
}

export const importAccounts = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => Input.parse(data))
  .handler(async ({ data, context }) => {
    const { data: isCw } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "chief_warden" });
    if (!isCw) throw new Error("Only the Chief Warden can import accounts");
    const { supabaseAdmin: admin } = await import("@/integrations/supabase/client.server");

    const { data: blocks } = await admin.from("hostel_blocks").select("id,code,name");
    const findBlock = (v: string) => {
      const k = v.toLowerCase().replace(/block/g, "").trim();
      return blocks?.find((b) => b.code.toLowerCase() === k || b.name.toLowerCase() === v.toLowerCase() || b.name.toLowerCase().replace(/block/g, "").trim() === k);
    };

    const results: Credential[] = [];

    async function createAccount(role: "student" | "warden" | "watchman", name: string, username: string, email: string, phone: string) {
      const password = tempPassword();
      const { data: created, error } = await admin.auth.admin.createUser({
        email, password, email_confirm: true, user_metadata: { full_name: name, username },
      });
      if (error || !created.user) {
        results.push({ role, name, username, email, password: "", status: error?.message ?? "Failed" });
        return null;
      }
      const uid = created.user.id;
      await admin.from("profiles").upsert({
        id: uid, email, full_name: name, username, phone: phone || null,
        must_change_password: true, onboarding_complete: role !== "student",
      });
      await admin.from("user_roles").insert({ user_id: uid, role });
      results.push({ role, name, username, email, password, status: "Created" });
      return uid;
    }

    const wardenByName = new Map<string, string>();
    for (const r of data.wardens) {
      const name = val(r, "Name"); const username = val(r, "Username").toLowerCase();
      if (!name || !username) continue;
      const email = (val(r, "Email") || `${username}@hpms.local`).toLowerCase();
      const phone = val(r, "Phone");
      const uid = await createAccount("warden", name, username, email, phone);
      if (!uid) continue;
      const { data: w } = await admin.from("wardens").insert({ user_id: uid, full_name: name, email, phone: phone || "0000000000", employee_id: username }).select("id").single();
      const block = findBlock(val(r, "Block"));
      if (w && block) await admin.from("warden_blocks").insert({ warden_id: w.id, block_id: block.id });
      if (w) { wardenByName.set(name.toLowerCase(), w.id); wardenByName.set(username, w.id); }
    }

    for (const r of data.security) {
      const name = val(r, "Name"); const username = val(r, "Username").toLowerCase();
      if (!name || !username) continue;
      const email = `${username}@hpms.local`;
      const phone = val(r, "Phone");
      const uid = await createAccount("watchman", name, username, email, phone);
      if (uid) await admin.from("watchmen").insert({ user_id: uid, full_name: name, email, phone: phone || "0000000000", employee_id: username });
    }

    for (const r of data.students) {
      const usn = val(r, "USN").toUpperCase(); const name = val(r, "Name");
      if (!usn || !name) continue;
      const email = (val(r, "Email") || `${usn.toLowerCase()}@hpms.local`).toLowerCase();
      const phone = val(r, "Phone");
      const uid = await createAccount("student", name, usn, email, phone);
      if (!uid) continue;
      const block = findBlock(val(r, "Block"));
      const floor = Number(val(r, "Floor")) || 1;
      let roomId: string | null = null;
      const roomNo = val(r, "Room");
      if (block && roomNo) {
        const { data: existing } = await admin.from("rooms").select("id").eq("block_id", block.id).eq("room_number", roomNo).maybeSingle();
        roomId = existing?.id ?? (await admin.from("rooms").insert({ block_id: block.id, room_number: roomNo, floor }).select("id").single()).data?.id ?? null;
      }
      const wardenKey = val(r, "Assigned Warden").toLowerCase();
      await admin.from("students").insert({
        user_id: uid, usn, full_name: name, email, mobile: phone || "", parent_mobile: val(r, "Parent Phone"),
        branch: val(r, "Branch"), year: Number(val(r, "Year").replace(/\D/g, "")) || 1, floor,
        block_id: block?.id ?? null, room_id: roomId, assigned_warden_id: wardenByName.get(wardenKey) ?? null,
      });
    }

    await admin.from("audit_logs").insert({
      actor_user_id: context.userId, action: "accounts.imported", entity_type: "import",
      metadata: { created: results.filter((r) => r.status === "Created").length, failed: results.filter((r) => r.status !== "Created").length },
    });
    return results;
  });
