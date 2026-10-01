import { FormEvent, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { QRCodeSVG } from "qrcode.react";
import { toast } from "sonner";
import { Clock, Eye, History, PlusCircle, QrCode } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Metric, NotificationsCard, StatusBadge, StudentPhoto } from "./shared";
import { rpc, type ReqJson } from "@/lib/hpms-data";
import { supabase } from "@/integrations/supabase/client";
import { formatDateTime, TYPE_LABEL } from "@/lib/hpms";

function toLocalInput(d: Date) {
  const off = d.getTimezoneOffset();
  return new Date(d.getTime() - off * 60000).toISOString().slice(0, 16);
}

function outingReturn(out: string) {
  return out ? `${out.slice(0, 10)}T19:00` : "";
}

function defaultTimes() {
  const out = new Date(Date.now() + 4.5 * 3600_000);
  const ret = new Date(out);
  ret.setHours(19, 0, 0, 0);
  if (ret <= out) ret.setDate(ret.getDate() + 1);
  return { out: toLocalInput(out), ret: toLocalInput(ret) };
}

export function StudentWorkspace() {
  const qc = useQueryClient();
  const { data: requests = [], isLoading } = useQuery({ queryKey: ["my-requests"], queryFn: () => rpc<ReqJson[]>("hpms_my_requests") });
  const [open, setOpen] = useState(false);
  const [type, setType] = useState<"outing" | "home_going" | "others">("outing");
  const [category, setCategory] = useState("Medical");
  const [times, setTimes] = useState(defaultTimes);
  const [busy, setBusy] = useState(false);
  const [viewing, setViewing] = useState<ReqJson | null>(null);
  const [warden, setWarden] = useState("auto");
  const { data: wardens = [] } = useQuery({ queryKey: ["warden-choices"], queryFn: async () => {
    const { data, error } = await supabase.from("wardens").select("id,full_name,status").eq("status", "active").order("full_name");
    if (error) throw error; return data ?? [];
  } });

  const active = requests.find((r) => r.qr && ["approved", "outside"].includes(r.status));
  const pending = requests.filter((r) => r.status === "pending").length;
  const me = requests[0]?.student;

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    try {
      const reason = String(f.get("reason") ?? "");
      await rpc("hpms_submit_permission", {
        _type: type,
        _destination: String(f.get("destination") ?? ""),
        _reason: type === "others" ? `[${category}] ${reason}` : reason,
        _out_at: new Date(times.out).toISOString(),
        _return_at: new Date(type === "outing" ? outingReturn(times.out) : times.ret).toISOString(),
        _contact: String(f.get("contact") ?? ""),
        _warden: warden === "auto" ? null : warden,
      });
      toast.success("Request submitted to your warden");
      setOpen(false);
      void qc.invalidateQueries();
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-3">
        <Metric label="Active pass" value={active ? "Ready" : "None"} icon={QrCode} />
        <Metric label="Pending requests" value={pending} icon={Clock} />
        <Metric label="Total requests" value={requests.length} icon={History} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          {active?.qr && (
            <Card className="rounded-2xl border-primary/40">
              <CardHeader><CardTitle>Your QR pass</CardTitle></CardHeader>
              <CardContent className="flex flex-col items-center gap-6 sm:flex-row">
                <div className="rounded-2xl bg-card p-3 ring-1 ring-border"><QRCodeSVG value={active.qr.code} size={180} /></div>
                <div className="space-y-2 text-sm">
                  <div className="flex items-center gap-3"><StudentPhoto path={active.student.photo_url} name={active.student.full_name} className="size-14" />
                    <div><p className="font-semibold">{active.student.full_name}</p><p className="text-muted-foreground">{active.student.usn} · {active.student.block} {active.student.room}</p></div></div>
                  <p className="font-mono text-xs">{active.qr.code}</p>
                  <p>{TYPE_LABEL[active.permission_type]} to <b>{active.destination}</b></p>
                  <p>Return by {formatDateTime(active.expected_return_at)}</p>
                  <StatusBadge status={active.status} />
                </div>
              </CardContent>
            </Card>
          )}

          <Card className="rounded-2xl">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Permission history</CardTitle>
              <Button onClick={() => { setTimes(defaultTimes()); setWarden("auto"); setOpen(true); }} className="gap-2"><PlusCircle className="size-4" /> New request</Button>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <Table>
                <TableHeader><TableRow><TableHead>Type</TableHead><TableHead>Destination</TableHead><TableHead>Out</TableHead><TableHead>Return</TableHead><TableHead>Status</TableHead><TableHead><span className="sr-only">View</span></TableHead></TableRow></TableHeader>
                <TableBody>
                  {isLoading && <TableRow><TableCell colSpan={6}>Loading…</TableCell></TableRow>}
                  {!isLoading && requests.length === 0 && <TableRow><TableCell colSpan={6} className="text-muted-foreground">No requests yet.</TableCell></TableRow>}
                  {requests.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell>{TYPE_LABEL[r.permission_type]}</TableCell>
                      <TableCell>{r.destination}</TableCell>
                      <TableCell>{formatDateTime(r.out_at)}</TableCell>
                      <TableCell>{formatDateTime(r.expected_return_at)}</TableCell>
                      <TableCell><StatusBadge status={r.status} />{r.rejection_reason && <p className="mt-1 text-xs text-muted-foreground">{r.rejection_reason}</p>}</TableCell>
                      <TableCell><Button variant="ghost" size="icon" aria-label={`View ${TYPE_LABEL[r.permission_type]} request`} onClick={() => setViewing(r)}><Eye className="size-4" /></Button></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>
        <div className="space-y-6">
          {me && me.late_count >= 3 && <Card className="rounded-2xl border-destructive"><CardContent className="pt-6 text-sm text-destructive">High risk: {me.late_count} late returns recorded. Your warden reviews every outing manually.</CardContent></Card>}
          <NotificationsCard />
        </div>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>New permission request</DialogTitle></DialogHeader>
          <form onSubmit={submit} className="space-y-4">
            <div className="space-y-2"><Label>Permission type</Label>
              <Select value={type} onValueChange={(v) => setType(v as typeof type)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value="outing">Outing</SelectItem><SelectItem value="home_going">Home going</SelectItem><SelectItem value="others">Others</SelectItem></SelectContent>
              </Select>
            </div>
            <div className="space-y-2"><Label>Send request to warden</Label>
              <Select value={warden} onValueChange={setWarden}><SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value="auto">My block warden</SelectItem>{wardens.map((w) => <SelectItem key={w.id} value={w.id}>{w.full_name}</SelectItem>)}</SelectContent></Select>
              <p className="text-xs text-muted-foreground">If your block warden is away, choose another warden. Your block warden still sees the request.</p>
            </div>
            {type === "others" && (
              <div className="space-y-2"><Label>Category</Label>
                <Select value={category} onValueChange={setCategory}><SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{["Medical", "Event", "Internship", "Emergency", "Official"].map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent></Select>
              </div>
            )}
            <div className="space-y-2"><Label htmlFor="destination">{type === "home_going" ? "Home address" : "Destination"}</Label><Input id="destination" name="destination" required /></div>
            <div className="space-y-2"><Label htmlFor="reason">Reason{type === "home_going" ? " / travel mode" : ""}</Label><Textarea id="reason" name="reason" required /></div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-2"><Label>Out time</Label><Input type="datetime-local" value={times.out} onChange={(e) => setTimes({ ...times, out: e.target.value })} required /></div>
              <div className="space-y-2"><Label>Expected return</Label>
                {type === "outing"
                  ? <Input type="datetime-local" value={outingReturn(times.out)} readOnly disabled />
                  : <Input type="datetime-local" value={times.ret} onChange={(e) => setTimes({ ...times, ret: e.target.value })} required />}
              </div>
            </div>
            {type !== "outing" && <div className="space-y-2"><Label htmlFor="contact">Parent / emergency contact</Label><Input id="contact" name="contact" placeholder="Defaults to registered parent number" /></div>}
            {type === "outing" && <p className="text-xs text-muted-foreground">Outings need at least 4 hours notice and must start before 7:00 PM. Return is fixed to 7:00 PM the same day.</p>}
            <Button type="submit" className="w-full" disabled={busy}>{busy ? "Submitting…" : "Submit request"}</Button>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(viewing)} onOpenChange={(next) => !next && setViewing(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>Permission details</DialogTitle></DialogHeader>
          {viewing && <div className="space-y-5">
            <div className="flex items-center gap-4 rounded-xl border p-4">
              <StudentPhoto path={viewing.student.photo_url} name={viewing.student.full_name} className="size-20" />
              <div><p className="font-semibold">{viewing.student.full_name}</p><p className="text-sm text-muted-foreground">{viewing.student.usn}</p><p className="text-sm">{viewing.student.block ?? "—"} · {viewing.student.room ?? "—"}</p></div>
            </div>
            {viewing.qr ? <div className="flex flex-col items-center gap-3 rounded-xl border p-5"><QRCodeSVG value={viewing.qr.payload || viewing.qr.code} size={190} /><p className="font-mono text-xs">{viewing.qr.code}</p><StatusBadge status={viewing.qr.status === "revoked" ? "cancelled" : viewing.status} /></div> : <div className="rounded-xl border p-5 text-center text-sm text-muted-foreground">A QR pass is created after approval.</div>}
            <dl className="grid grid-cols-2 gap-3 text-sm"><div><dt className="text-muted-foreground">Type</dt><dd>{TYPE_LABEL[viewing.permission_type]}</dd></div><div><dt className="text-muted-foreground">Destination</dt><dd>{viewing.destination}</dd></div><div><dt className="text-muted-foreground">Out</dt><dd>{formatDateTime(viewing.out_at)}</dd></div><div><dt className="text-muted-foreground">Return</dt><dd>{formatDateTime(viewing.expected_return_at)}</dd></div></dl>
          </div>}
        </DialogContent>
      </Dialog>
    </div>
  );
}
