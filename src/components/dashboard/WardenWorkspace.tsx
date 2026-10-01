import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { AlertTriangle, CheckCircle, Clock, Eye, Users, XCircle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Metric, NotificationsCard, RequestDetailsDialog, StatusBadge, StudentPhoto } from "./shared";
import { rpc, type ReqJson } from "@/lib/hpms-data";
import { formatDateTime, TYPE_LABEL } from "@/lib/hpms";

export function RequestList({ requests, canAct }: { requests: ReqJson[]; canAct: boolean }) {
  const qc = useQueryClient();
  const [filter, setFilter] = useState("pending");
  const [search, setSearch] = useState("");
  const [rejecting, setRejecting] = useState<ReqJson | null>(null);
  const [reason, setReason] = useState("");
  const [viewing, setViewing] = useState<ReqJson | null>(null);

  const list = useMemo(() => requests.filter((r) =>
    (filter === "all" || r.status === filter) &&
    `${r.student.full_name} ${r.student.usn} ${r.student.room ?? ""}`.toLowerCase().includes(search.toLowerCase())), [requests, filter, search]);

  async function act(r: ReqJson, action: "approve" | "reject" | "cancel", why?: string) {
    try {
      await rpc("hpms_decide", { _req: r.id, _action: action, _reason: why ?? null });
      toast.success(action === "approve" ? "Approved — QR issued and parent notified" : action === "reject" ? "Request rejected" : "Cancelled by parent — QR revoked");
      void qc.invalidateQueries();
    } catch (e) { toast.error((e as Error).message); }
  }

  return (
    <Card className="rounded-2xl">
      <CardHeader className="gap-3">
        <CardTitle>Permission requests</CardTitle>
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <Tabs value={filter} onValueChange={setFilter}><TabsList className="flex-wrap">
            {["pending", "approved", "outside", "late_return", "rejected", "cancelled", "all"].map((s) => <TabsTrigger key={s} value={s} className="capitalize">{s.replace("_", " ")}</TabsTrigger>)}
          </TabsList></Tabs>
          <Input placeholder="Search name, USN or room" value={search} onChange={(e) => setSearch(e.target.value)} className="md:w-64" />
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {list.length === 0 && <p className="py-8 text-center text-sm text-muted-foreground">No requests in this view.</p>}
        {list.map((r) => (
          <div key={r.id} className="flex flex-col gap-3 rounded-2xl border p-4 md:flex-row md:items-center">
            <StudentPhoto path={r.student.photo_url} name={r.student.full_name} className="size-14" />
            <div className="flex-1 space-y-1 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold">{r.student.full_name}</span>
                <span className="text-muted-foreground">{r.student.usn} · {r.student.block} {r.student.room}</span>
                {r.student.late_count >= 3 && <Badge variant="destructive">High Risk Student</Badge>}
                <StatusBadge status={r.status} />
              </div>
              <p>{TYPE_LABEL[r.permission_type]} → <b>{r.destination}</b> · {r.reason}</p>
              <p className="text-xs text-muted-foreground">Out {formatDateTime(r.out_at)} · Return {formatDateTime(r.expected_return_at)} · Late returns {r.student.late_count}</p>
              {r.student.parent_mobile && <p className="text-xs">Parent: {r.student.parent_mobile}</p>}
              {r.chosen_warden && <p className="text-xs text-muted-foreground">Sent to: {r.chosen_warden}</p>}
              {r.qr && <p className="font-mono text-xs text-muted-foreground">{r.qr.code}</p>}
            </div>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="outline" className="gap-1" onClick={() => setViewing(r)}><Eye className="size-4" /> View</Button>
            {canAct && (
              <>
                {r.status === "pending" && <><Button size="sm" onClick={() => void act(r, "approve")}>Approve</Button>
                  <Button size="sm" variant="outline" onClick={() => { setReason(""); setRejecting(r); }}>Reject</Button></>}
                {(r.status === "approved" || r.status === "pending") && <Button size="sm" variant="destructive" onClick={() => void act(r, "cancel", "Cancelled at parent's request")}>Cancel by Parent</Button>}
              </>
            )}
            </div>
          </div>
        ))}
      </CardContent>
      <RequestDetailsDialog request={viewing} onClose={() => setViewing(null)} />
      <Dialog open={!!rejecting} onOpenChange={(o) => !o && setRejecting(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Reject request</DialogTitle></DialogHeader>
          <Textarea placeholder="Reason (required)" value={reason} onChange={(e) => setReason(e.target.value)} />
          <DialogFooter><Button disabled={!reason.trim()} onClick={() => { if (rejecting) void act(rejecting, "reject", reason); setRejecting(null); }}>Reject</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

export function WardenWorkspace() {
  const { data: requests = [] } = useQuery({ queryKey: ["warden-requests"], queryFn: () => rpc<ReqJson[]>("hpms_warden_requests") });
  const count = (s: string) => requests.filter((r) => r.status === s).length;
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <Metric label="Pending" value={count("pending")} icon={Clock} />
        <Metric label="Approved" value={count("approved")} icon={CheckCircle} />
        <Metric label="Rejected" value={count("rejected")} icon={XCircle} />
        <Metric label="Students outside" value={count("outside")} icon={Users} />
        <Metric label="Late returns" value={count("late_return")} icon={AlertTriangle} />
      </div>
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <RequestList requests={requests} canAct />
        <NotificationsCard />
      </div>
    </div>
  );
}
