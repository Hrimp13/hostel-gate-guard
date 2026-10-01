import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Bell, UserRound } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { rpc, usePhoto, type ReqJson } from "@/lib/hpms-data";
import { formatDateTime, STATUS_LABEL, TYPE_LABEL } from "@/lib/hpms";
import { supabase } from "@/integrations/supabase/client";
import { updateMySettings } from "@/lib/admin.functions";
import type { Account } from "@/hooks/use-account";
import { QRCodeSVG } from "qrcode.react";

const initials = (name: string) => name.split(" ").map((p) => p[0]).join("").slice(0, 2).toUpperCase();

export function StudentPhoto({ path, name, className = "size-10" }: { path: string | null | undefined; name: string; className?: string }) {
  const url = usePhoto(path);
  return (
    <Avatar className={className}>
      {url && <AvatarImage src={url} alt={name} className="object-cover" loading="eager" decoding="async" />}
      <AvatarFallback>{initials(name)}</AvatarFallback>
    </Avatar>
  );
}

/** Large rectangular portrait for identity checks (security gate, detail views). */
export function StudentPortrait({ path, name, className = "h-56 w-44" }: { path: string | null | undefined; name: string; className?: string }) {
  const url = usePhoto(path);
  const [loaded, setLoaded] = useState(false);
  return (
    <div className={`relative overflow-hidden rounded-2xl border bg-muted ${className}`}>
      {(!url || !loaded) && <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-muted-foreground">
        {path && url !== null ? <div className="size-full animate-pulse bg-muted-foreground/10" /> : <><UserRound className="size-10" /><span className="text-xs">{path ? "Loading photo…" : "No photo uploaded"}</span></>}
      </div>}
      {url && <img src={url} alt={`Photograph of ${name}`} className={`size-full object-cover transition-opacity ${loaded ? "opacity-100" : "opacity-0"}`} onLoad={() => setLoaded(true)} decoding="async" />}
    </div>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const variant = status === "rejected" || status === "cancelled" || status === "late_return" ? "destructive"
    : status === "pending" ? "outline" : status === "completed" ? "secondary" : "default";
  return <Badge variant={variant}>{STATUS_LABEL[status] ?? status}</Badge>;
}

export function Metric({ label, value, icon: Icon }: { label: string; value: number | string; icon: React.ComponentType<{ className?: string }> }) {
  return (
    <Card className="rounded-2xl">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">{label}</CardTitle>
        <Icon className="size-4 text-primary" />
      </CardHeader>
      <CardContent><div className="text-3xl font-semibold">{value}</div></CardContent>
    </Card>
  );
}

function Field({ label, value }: { label: string; value: React.ReactNode }) {
  return <div><dt className="text-xs text-muted-foreground">{label}</dt><dd className="font-medium">{value || "—"}</dd></div>;
}

/** Full student + request details, used by wardens and the chief warden. */
export function RequestDetailsDialog({ request, onClose }: { request: ReqJson | null; onClose: () => void }) {
  return (
    <Dialog open={Boolean(request)} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <DialogHeader><DialogTitle>Student & request details</DialogTitle></DialogHeader>
        {request && <div className="space-y-5">
          <div className="flex flex-col gap-5 sm:flex-row">
            <StudentPortrait path={request.student.photo_url} name={request.student.full_name} className="h-60 w-full sm:w-48" />
            <dl className="grid flex-1 grid-cols-2 gap-3 text-sm">
              <div className="col-span-2"><p className="text-lg font-semibold">{request.student.full_name}</p>{request.student.late_count >= 3 && <Badge variant="destructive">High Risk Student</Badge>}</div>
              <Field label="USN" value={request.student.usn} />
              <Field label="Branch / Year" value={`${request.student.branch} · Year ${request.student.year}`} />
              <Field label="Block" value={request.student.block} />
              <Field label="Room / Floor" value={`${request.student.room ?? "—"} · Floor ${request.student.floor ?? "—"}`} />
              <Field label="Student mobile" value={request.student.mobile} />
              <Field label="Email" value={request.student.email} />
              {request.student.parent_mobile && <Field label="Parent mobile" value={request.student.parent_mobile} />}
              <Field label="Late returns" value={String(request.student.late_count)} />
            </dl>
          </div>
          <dl className="grid grid-cols-2 gap-3 rounded-xl border p-4 text-sm sm:grid-cols-3">
            <Field label="Type" value={TYPE_LABEL[request.permission_type]} />
            <Field label="Destination" value={request.destination} />
            <Field label="Status" value={<StatusBadge status={request.status} />} />
            <Field label="Out" value={formatDateTime(request.out_at)} />
            <Field label="Return" value={formatDateTime(request.expected_return_at)} />
            <Field label="Requested to" value={request.chosen_warden ?? request.warden ?? "Block warden"} />
            <div className="col-span-2 sm:col-span-3"><Field label="Reason" value={request.reason} /></div>
            {request.rejection_reason && <div className="col-span-2 sm:col-span-3"><Field label="Note" value={request.rejection_reason} /></div>}
          </dl>
          {request.qr && <div className="flex flex-col items-center gap-2 rounded-xl border p-4"><QRCodeSVG value={request.qr.payload || request.qr.code} size={160} /><p className="font-mono text-xs">{request.qr.code}</p></div>}
        </div>}
      </DialogContent>
    </Dialog>
  );
}

/** Own-account settings for wardens and the chief warden. */
export function SettingsDialog({ account, open, onOpenChange }: { account: Account; open: boolean; onOpenChange: (o: boolean) => void }) {
  const qc = useQueryClient();
  const save = useServerFn(updateMySettings);
  const [name, setName] = useState(account.fullName);
  const [phone, setPhone] = useState("");
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [busy, setBusy] = useState(false);

  async function saveProfile() {
    setBusy(true);
    try { await save({ data: { full_name: name, phone } }); toast.success("Profile updated"); void qc.invalidateQueries(); }
    catch (e) { toast.error((e as Error).message); } finally { setBusy(false); }
  }
  async function savePassword() {
    if (pw.length < 8) { toast.error("Password must be at least 8 characters"); return; }
    if (pw !== pw2) { toast.error("Passwords do not match"); return; }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password: pw });
    setBusy(false);
    if (error) toast.error(error.message); else { toast.success("Password changed"); setPw(""); setPw2(""); }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader><DialogTitle>Settings</DialogTitle></DialogHeader>
        <div className="space-y-5">
          <div className="space-y-3 rounded-xl border p-4">
            <p className="text-sm font-medium">Profile</p>
            <div className="space-y-1"><Label htmlFor="set-name">Display name</Label><Input id="set-name" value={name} onChange={(e) => setName(e.target.value)} /></div>
            <div className="space-y-1"><Label htmlFor="set-phone">Phone</Label><Input id="set-phone" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Leave blank to keep current" /></div>
            <p className="text-xs text-muted-foreground">Signed in as {account.username ?? account.email}</p>
            <Button size="sm" disabled={busy} onClick={() => void saveProfile()}>Save profile</Button>
          </div>
          <div className="space-y-3 rounded-xl border p-4">
            <p className="text-sm font-medium">Change password</p>
            <Input type="password" placeholder="New password" value={pw} onChange={(e) => setPw(e.target.value)} />
            <Input type="password" placeholder="Confirm new password" value={pw2} onChange={(e) => setPw2(e.target.value)} />
            <Button size="sm" disabled={busy} onClick={() => void savePassword()}>Update password</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

type Notice = { id: string; title: string; message: string; created_at: string; notification_type: string };

export function NotificationsCard() {
  const { data = [] } = useQuery({ queryKey: ["notifications"], queryFn: () => rpc<Notice[]>("hpms_my_notifications") });
  return (
    <Card className="rounded-2xl">
      <CardHeader><CardTitle className="flex items-center gap-2 text-base"><Bell className="size-4" /> Notifications</CardTitle></CardHeader>
      <CardContent className="max-h-80 space-y-3 overflow-y-auto">
        {data.length === 0 && <p className="text-sm text-muted-foreground">No notifications yet.</p>}
        {data.map((n) => (
          <div key={n.id} className="rounded-xl border p-3">
            <p className="text-sm font-medium">{n.title}</p>
            <p className="text-xs text-muted-foreground">{n.message}</p>
            <p className="mt-1 text-[10px] text-muted-foreground">{formatDateTime(n.created_at)}</p>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
