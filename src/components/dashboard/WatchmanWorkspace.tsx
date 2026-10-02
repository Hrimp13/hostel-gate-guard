import { FormEvent, useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Camera, CameraOff, CheckCircle2, LogIn, LogOut, XCircle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StatusBadge, StudentPortrait } from "./shared";
import { rpc, type ReqJson } from "@/lib/hpms-data";
import { codeFromPayload, formatDateTime, TYPE_LABEL } from "@/lib/hpms";

type ScanResult = { result: string; message?: string; request?: ReqJson };
type ScanLog = { id: string; scan_type: string; scanned_at: string; name: string; usn: string; code: string };

const MESSAGES: Record<string, string> = {
  DENIED_CANCELLED: "ENTRY DENIED – CANCELLED BY PARENT",
  DENIED_USED: "ENTRY DENIED – PASS ALREADY USED",
  INVALID: "INVALID QR CODE",
  OUT_RECORDED: "EXIT RECORDED",
  IN_RECORDED: "RETURN RECORDED – PASS CLOSED",
  IN_RECORDED_LATE: "LATE RETURN RECORDED – PARENT & WARDEN ALERTED",
};

export function WatchmanWorkspace() {
  const qc = useQueryClient();
  const [code, setCode] = useState("");
  const [scan, setScan] = useState<ScanResult | null>(null);
  const [camera, setCamera] = useState(false);
  const scannerRef = useRef<{ stop: () => Promise<void> } | null>(null);
  const { data: logs = [] } = useQuery({ queryKey: ["recent-scans"], queryFn: () => rpc<ScanLog[]>("hpms_recent_scans") });

  async function lookup(raw: string) {
    const c = codeFromPayload(raw);
    setCode(c);
    try { setScan(await rpc<ScanResult>("hpms_scan", { _code: c, _commit: false })); }
    catch (e) { toast.error((e as Error).message); }
  }

  async function commit() {
    try {
      const res = await rpc<ScanResult>("hpms_scan", { _code: code, _commit: true });
      setScan(res);
      toast.success(MESSAGES[res.result] ?? res.result);
      void qc.invalidateQueries();
    } catch (e) { toast.error((e as Error).message); }
  }

  useEffect(() => {
    if (!camera) return;
    let cancelled = false;
    void import("html5-qrcode").then(async ({ Html5Qrcode }) => {
      if (cancelled) return;
      const s = new Html5Qrcode("qr-reader");
      scannerRef.current = s;
      try {
        await s.start({ facingMode: "environment" }, { fps: 10, qrbox: 240 }, (text) => {
          setCamera(false);
          void lookup(text);
        }, () => {});
      } catch { toast.error("Camera unavailable — enter the pass code manually."); setCamera(false); }
    });
    return () => { cancelled = true; void scannerRef.current?.stop().catch(() => {}); scannerRef.current = null; };
  }, [camera]);

  const r = scan?.request;
  const denied = scan?.result.startsWith("DENIED") || scan?.result === "INVALID";

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
      <div className="space-y-6">
        <Card className="rounded-2xl">
          <CardHeader><CardTitle>Scan QR pass</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div id="qr-reader" className={camera ? "mx-auto max-w-sm overflow-hidden rounded-2xl" : "hidden"} />
            <Button variant={camera ? "outline" : "default"} className="w-full gap-2" onClick={() => setCamera((c) => !c)}>
              {camera ? <><CameraOff className="size-4" /> Stop camera</> : <><Camera className="size-4" /> Start camera scanner</>}
            </Button>
            <form className="flex gap-2" onSubmit={(e: FormEvent) => { e.preventDefault(); void lookup(code); }}>
              <Input placeholder="Or type pass code e.g. HPMS-…" value={code} onChange={(e) => setCode(e.target.value)} />
              <Button type="submit" variant="secondary">Verify</Button>
            </form>
          </CardContent>
        </Card>

        {scan && (
          <Card className={`overflow-hidden rounded-2xl border-4 ${denied ? "border-destructive" : "border-success"}`}>
            <div className={`flex items-center gap-4 p-6 ${denied ? "bg-destructive text-destructive-foreground" : "bg-success text-success-foreground"}`} role="status">
              {denied ? <XCircle className="size-16 shrink-0" /> : <CheckCircle2 className="size-16 shrink-0" />}
              <div>
                <p className="text-3xl font-extrabold tracking-wide">{denied ? "✗ STOP" : "✓ ALLOW"}</p>
                <p className="text-sm font-semibold opacity-90">{MESSAGES[scan.result] ?? (scan.result === "READY_OUT" ? "ENTRY ACCEPTED – READY FOR EXIT" : "ENTRY ACCEPTED – READY FOR RETURN")}</p>
              </div>
            </div>
            {r && (
              <CardContent className="flex flex-col gap-5 sm:flex-row">
                <div className="space-y-1"><StudentPortrait path={r.student.photo_url} name={r.student.full_name} className="h-64 w-full sm:w-52" /><p className="text-center text-xs text-muted-foreground">Match this face with the student before allowing exit</p></div>
                <div className="grid flex-1 grid-cols-2 gap-x-4 gap-y-2 text-sm">
                  <span className="text-muted-foreground">Name</span><b>{r.student.full_name}</b>
                  <span className="text-muted-foreground">USN</span><span>{r.student.usn}</span>
                  <span className="text-muted-foreground">Block / Room</span><span>{r.student.block} · {r.student.room}</span>
                  <span className="text-muted-foreground">Warden</span><span>{r.warden ?? "—"}</span>
                  <span className="text-muted-foreground">Type</span><span>{TYPE_LABEL[r.permission_type]}</span>
                  <span className="text-muted-foreground">Destination</span><span>{r.destination}</span>
                  <span className="text-muted-foreground">Approved</span><span>{formatDateTime(r.approved_at)}</span>
                  <span className="text-muted-foreground">Return by</span><span>{formatDateTime(r.expected_return_at)}</span>
                  <span className="text-muted-foreground">Status</span><span><StatusBadge status={r.status} /></span>
                </div>
              </CardContent>
            )}
            {(scan.result === "READY_OUT" || scan.result === "READY_IN") && (
              <CardContent>
                <Button size="lg" className="h-14 w-full gap-2 bg-success text-lg text-success-foreground hover:bg-success/90" onClick={() => void commit()}>
                  {scan.result === "READY_OUT" ? <><LogOut className="size-4" /> Verify OUT</> : <><LogIn className="size-4" /> Verify IN</>}
                </Button>
              </CardContent>
            )}
          </Card>
        )}
      </div>

      <Card className="rounded-2xl">
        <CardHeader><CardTitle className="text-base">Recent scans</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {logs.length === 0 && <p className="text-sm text-muted-foreground">No scans yet.</p>}
          {logs.map((l) => (
            <div key={l.id} className="flex items-center justify-between rounded-xl border p-3 text-sm">
              <div><p className="font-medium">{l.name}</p><p className="text-xs text-muted-foreground">{l.usn} · {formatDateTime(l.scanned_at)}</p></div>
              <span className={`rounded-md px-2 py-1 text-xs font-bold uppercase ${l.scan_type === "exit" ? "bg-warning/20 text-warning-foreground" : "bg-success/15 text-success"}`}>{l.scan_type === "exit" ? "OUT" : "IN"}</span>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
