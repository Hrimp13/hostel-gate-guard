import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { AlertTriangle, Clock, Download, FileSpreadsheet, KeyRound, Pencil, QrCode, Trash2, ShieldCheck, Upload, UserCog, Users } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Metric, StudentPhoto } from "./shared";
import { RequestList } from "./WardenWorkspace";
import { rpc, type ReqJson } from "@/lib/hpms-data";
import { formatDateTime, STATUS_LABEL, TYPE_LABEL } from "@/lib/hpms";
import { exportExcel, exportPdf, readWorkbook } from "@/lib/exporters";
import { importAccounts } from "@/lib/import.functions";
import { deleteStudent, resetStudentPassword } from "@/lib/admin.functions";
import { StaffManager } from "./StaffManager";
import { BlocksManager } from "./PlacementTools";
import { forgetPhoto } from "@/lib/hpms";
import { supabase } from "@/integrations/supabase/client";

type Overview = {
  students: number; wardens: number; security: number; outside: number; pending: number; late_today: number; scans_today: number;
  student_list: { id: string; user_id: string | null; full_name: string; usn: string; email: string; mobile: string; branch: string; year: number; block_id: string | null; block: string | null; room_id: string | null; room: string | null; late_count: number; photo_url: string | null; username: string | null }[];
  warden_list: { id: string; full_name: string; email: string; phone: string; status: string; username: string | null; blocks: string | null }[];
  security_list: { id: string; full_name: string; phone: string; status: string; username: string | null }[];
  requests: ReqJson[];
  audit: { action: string; created_at: string; actor: string | null; metadata: Record<string, unknown> }[];
  sms: { title: string; message: string; created_at: string }[];
};

type Cred = { role: string; name: string; username: string; email: string; password: string; status: string };

export function ChiefWardenWorkspace() {
  const qc = useQueryClient();
  const { data, isLoading, error } = useQuery({ queryKey: ["cw-overview"], queryFn: () => rpc<Overview>("hpms_cw_overview") });
  const runImport = useServerFn(importAccounts);
  const runDeleteStudent = useServerFn(deleteStudent);
  const runResetPw = useServerFn(resetStudentPassword);
  const [search, setSearch] = useState("");
  const [creds, setCreds] = useState<Cred[]>([]);
  const [importing, setImporting] = useState(false);
  const [editing, setEditing] = useState<Overview["student_list"][number] | null>(null);
  const [editBlock, setEditBlock] = useState("");
  const [editRoom, setEditRoom] = useState("");
  const [editYear, setEditYear] = useState("1");
  const [editPhoto, setEditPhoto] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const { data: placements = { blocks: [], rooms: [] } } = useQuery({ queryKey: ["placements"], queryFn: async () => {
    const [{ data: blocks, error: blockError }, { data: rooms, error: roomError }] = await Promise.all([
      supabase.from("hostel_blocks").select("id,name").order("name"),
      supabase.from("rooms").select("id,block_id,room_number,floor").order("room_number"),
    ]);
    if (blockError) throw blockError; if (roomError) throw roomError;
    return { blocks: blocks ?? [], rooms: rooms ?? [] };
  } });

  async function removeStudent(s: Overview["student_list"][number]) {
    if (!window.confirm(`Delete ${s.full_name} (${s.usn}) and all of their permission records? This cannot be undone.`)) return;
    try { await runDeleteStudent({ data: { id: s.id } }); toast.success("Student deleted"); void qc.invalidateQueries(); }
    catch (e) { toast.error((e as Error).message); }
  }
  async function resetPw(s: Overview["student_list"][number]) {
    const pw = window.prompt(`New temporary password for ${s.full_name} (min 8 characters)`);
    if (!pw) return;
    try { await runResetPw({ data: { id: s.id, password: pw } }); toast.success("Password reset — student must change it on next sign-in"); }
    catch (e) { toast.error((e as Error).message); }
  }

  if (isLoading) return <p className="text-sm text-muted-foreground">Loading overview…</p>;
  if (error || !data) return <p className="text-sm text-destructive">Could not load the overview: {(error as Error)?.message}</p>;

  const students = data.student_list.filter((s) => `${s.full_name} ${s.usn} ${s.room ?? ""}`.toLowerCase().includes(search.toLowerCase()));
  const reportRows = data.requests.map((r) => ({
    USN: r.student.usn, Name: r.student.full_name, Block: r.student.block ?? "", Room: r.student.room ?? "",
    Type: TYPE_LABEL[r.permission_type], Destination: r.destination, Out: formatDateTime(r.out_at),
    Return: formatDateTime(r.expected_return_at), Status: STATUS_LABEL[r.status] ?? r.status, "Pass code": r.qr?.code ?? "",
  }));
  const wardenRows = data.warden_list.map((w) => ({ Name: w.full_name, Username: w.username ?? "", Email: w.email, Phone: w.phone, Blocks: w.blocks ?? "", Status: w.status }));
  const credRows = creds.map((c) => ({ Role: c.role, Name: c.name, Username: c.username, Email: c.email, "Temporary password": c.password, Status: c.status }));

  async function onFile(file: File) {
    setImporting(true);
    try {
      const sheets = await readWorkbook(file);
      const result = await runImport({ data: sheets });
      setCreds(result);
      toast.success(`${result.filter((r) => r.status === "Created").length} accounts created`);
      void qc.invalidateQueries();
    } catch (e) { toast.error((e as Error).message); }
    finally { setImporting(false); }
  }

  function beginEdit(student: Overview["student_list"][number]) {
    setEditing(student); setEditBlock(student.block_id ?? ""); setEditRoom(student.room_id ?? ""); setEditYear(String(student.year)); setEditPhoto(null);
  }

  async function saveStudent() {
    if (!editing || !editBlock || !editRoom) { toast.error("Select a block and room"); return; }
    setSaving(true);
    try {
      let photoPath: string | null = null;
      if (editPhoto) {
        if (!["image/jpeg", "image/png", "image/webp"].includes(editPhoto.type) || editPhoto.size > 5 * 1024 * 1024) throw new Error("Use a JPG, PNG, or WebP photograph smaller than 5 MB");
        if (!editing.user_id) throw new Error("This student does not have a linked account");
        const ext = editPhoto.name.split(".").pop()?.toLowerCase() ?? "jpg";
        photoPath = `${editing.user_id}/profile.${ext}`;
        const { error: uploadError } = await supabase.storage.from("student-photos").upload(photoPath, editPhoto, { upsert: true, contentType: editPhoto.type });
        if (uploadError) throw uploadError;
        forgetPhoto(photoPath);
      }
      const updateArgs = { _student: editing.id, _block: editBlock, _room: editRoom, _year: Number(editYear), ...(photoPath ? { _photo_url: photoPath } : {}) };
      const { error: updateError } = await supabase.rpc("hpms_update_student_placement", updateArgs);
      if (updateError) throw updateError;
      toast.success("Student placement updated"); setEditing(null); await qc.invalidateQueries();
    } catch (e) { toast.error((e as Error).message); }
    finally { setSaving(false); }
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
        <Metric label="Total students" value={data.students} icon={Users} />
        <Metric label="Total wardens" value={data.wardens} icon={UserCog} />
        <Metric label="Security staff" value={data.security} icon={ShieldCheck} />
        <Metric label="Students outside" value={data.outside} icon={Users} />
        <Metric label="Pending requests" value={data.pending} icon={Clock} />
        <Metric label="Late returns today" value={data.late_today} icon={AlertTriangle} />
        <Metric label="QR scans today" value={data.scans_today} icon={QrCode} />
      </div>

      <Tabs defaultValue="students">
        <TabsList className="flex h-auto flex-wrap">
          {["students", "wardens", "security", "blocks", "requests", "import", "reports", "audit"].map((t) => <TabsTrigger key={t} value={t} className="capitalize">{t}</TabsTrigger>)}
        </TabsList>

        <TabsContent value="students">
          <Card className="rounded-2xl"><CardHeader className="flex flex-row items-center justify-between gap-3"><CardTitle>Student directory</CardTitle>
            <Input placeholder="Search name, USN or room" value={search} onChange={(e) => setSearch(e.target.value)} className="max-w-xs" /></CardHeader>
            <CardContent className="overflow-x-auto"><Table>
              <TableHeader><TableRow><TableHead>Student</TableHead><TableHead>USN</TableHead><TableHead>Branch / Year</TableHead><TableHead>Block / Room</TableHead><TableHead>Late</TableHead><TableHead><span className="sr-only">Edit</span></TableHead></TableRow></TableHeader>
              <TableBody>{students.map((s) => (
                <TableRow key={s.id}>
                  <TableCell><div className="flex items-center gap-3"><StudentPhoto path={s.photo_url} name={s.full_name} /><div><p className="font-medium">{s.full_name}</p><p className="text-xs text-muted-foreground">{s.email}</p></div></div></TableCell>
                  <TableCell>{s.usn}</TableCell><TableCell>{s.branch} · Y{s.year}</TableCell><TableCell>{s.block ?? "—"} · {s.room ?? "—"}</TableCell>
                  <TableCell>{s.late_count >= 3 ? <Badge variant="destructive">High risk ({s.late_count})</Badge> : s.late_count}</TableCell>
                   <TableCell className="whitespace-nowrap"><Button variant="ghost" size="icon" aria-label={`Edit ${s.full_name}`} onClick={() => beginEdit(s)}><Pencil className="size-4" /></Button>
                     <Button variant="ghost" size="icon" aria-label={`Reset password for ${s.full_name}`} onClick={() => void resetPw(s)}><KeyRound className="size-4" /></Button>
                     <Button variant="ghost" size="icon" aria-label={`Delete ${s.full_name}`} onClick={() => void removeStudent(s)}><Trash2 className="size-4 text-destructive" /></Button></TableCell>
                </TableRow>))}
                {students.length === 0 && <TableRow><TableCell colSpan={6} className="text-muted-foreground">No students found.</TableCell></TableRow>}
              </TableBody></Table></CardContent></Card>
        </TabsContent>

        <TabsContent value="wardens"><StaffManager kind="warden" rows={data.warden_list} blocks={placements.blocks} /></TabsContent>
        <TabsContent value="security"><StaffManager kind="watchman" rows={data.security_list} blocks={placements.blocks} /></TabsContent>
        <TabsContent value="blocks"><BlocksManager /></TabsContent>

        <TabsContent value="requests"><RequestList requests={data.requests} canAct /></TabsContent>

        <TabsContent value="import">
          <Card className="rounded-2xl"><CardHeader><CardTitle>Excel import</CardTitle></CardHeader>
            <CardContent className="space-y-4 text-sm">
              <p className="text-muted-foreground">Upload one workbook with three sheets — <b>Students</b> (USN, Name, Email, Phone, Parent Phone, Branch, Year, Block, Floor, Room, Assigned Warden), <b>Wardens</b> (Name, Username, Email, Phone, Block) and <b>Security</b> (Name, Username, Shift, Phone). Each person gets an account with a temporary password and must change it on first sign-in.</p>
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" className="gap-2" onClick={() => void exportExcel("hpms-import-template.xlsx", {
                  Students: [{ USN: "", Name: "", Email: "", Phone: "", "Parent Phone": "", Branch: "", Year: "", Block: "A", Floor: "", Room: "", "Assigned Warden": "" }],
                  Wardens: [{ Name: "", Username: "", Email: "", Phone: "", Block: "A" }],
                  Security: [{ Name: "", Username: "", Shift: "Morning", Phone: "" }],
                })}><FileSpreadsheet className="size-4" /> Download template</Button>
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-md bg-primary px-4 py-2 font-medium text-primary-foreground">
                  <Upload className="size-4" /> {importing ? "Importing…" : "Upload workbook"}
                  <input type="file" accept=".xlsx,.xls" className="hidden" disabled={importing} onChange={(e) => { const f = e.target.files?.[0]; if (f) void onFile(f); e.target.value = ""; }} />
                </label>
              </div>
              {creds.length > 0 && (
                <div className="space-y-3">
                  <div className="flex gap-2">
                    <Button size="sm" className="gap-2" onClick={() => void exportExcel("hpms-credentials.xlsx", { Credentials: credRows })}><Download className="size-4" /> Credentials Excel</Button>
                    <Button size="sm" variant="outline" className="gap-2" onClick={() => void exportPdf("hpms-credentials.pdf", "HPMS issued credentials", credRows)}><Download className="size-4" /> Credentials PDF</Button>
                  </div>
                  <p className="text-xs text-destructive">Temporary passwords are shown only once. Download them now.</p>
                  <Table><TableHeader><TableRow><TableHead>Role</TableHead><TableHead>Name</TableHead><TableHead>Username</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
                    <TableBody>{creds.map((c, i) => <TableRow key={i}><TableCell>{c.role}</TableCell><TableCell>{c.name}</TableCell><TableCell>{c.username}</TableCell><TableCell>{c.status}</TableCell></TableRow>)}</TableBody></Table>
                </div>
              )}
            </CardContent></Card>
        </TabsContent>

        <TabsContent value="reports">
          <Card className="rounded-2xl"><CardHeader><CardTitle>Reports & exports</CardTitle></CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-2">
              <Button variant="outline" className="gap-2" onClick={() => void exportExcel("hpms-permissions.xlsx", { Permissions: reportRows })}><Download className="size-4" /> Permission report (Excel)</Button>
              <Button variant="outline" className="gap-2" onClick={() => void exportPdf("hpms-permissions.pdf", "HPMS permission report", reportRows)}><Download className="size-4" /> Permission report (PDF)</Button>
              <Button variant="outline" className="gap-2" onClick={() => void exportExcel("hpms-wardens.xlsx", { Wardens: wardenRows })}><Download className="size-4" /> Warden list (Excel)</Button>
              <Button variant="outline" className="gap-2" onClick={() => void exportPdf("hpms-wardens.pdf", "HPMS warden list", wardenRows)}><Download className="size-4" /> Warden list (PDF)</Button>
              <Button variant="outline" className="gap-2" onClick={() => void exportExcel("hpms-students.xlsx", { Students: data.student_list.map((s) => ({ USN: s.usn, Name: s.full_name, Username: s.username ?? "", Email: s.email, Branch: s.branch, Year: s.year, Block: s.block ?? "", Room: s.room ?? "", "Late count": s.late_count })) })}><Download className="size-4" /> Student list (Excel)</Button>
            </CardContent></Card>
          <Card className="mt-6 rounded-2xl"><CardHeader><CardTitle>Parent SMS log</CardTitle></CardHeader>
            <CardContent className="space-y-2">{data.sms.length === 0 && <p className="text-sm text-muted-foreground">No parent messages yet.</p>}
              {data.sms.map((m, i) => <div key={i} className="rounded-xl border p-3 text-sm"><p className="font-medium">{m.title}</p><p className="text-muted-foreground">{m.message}</p><p className="text-[10px] text-muted-foreground">{formatDateTime(m.created_at)}</p></div>)}</CardContent></Card>
        </TabsContent>

        <TabsContent value="audit">
          <Card className="rounded-2xl"><CardHeader><CardTitle>Audit log</CardTitle></CardHeader><CardContent className="overflow-x-auto"><Table>
            <TableHeader><TableRow><TableHead>When</TableHead><TableHead>Who</TableHead><TableHead>Action</TableHead><TableHead>Details</TableHead></TableRow></TableHeader>
            <TableBody>{data.audit.map((a, i) => <TableRow key={i}><TableCell>{formatDateTime(a.created_at)}</TableCell><TableCell>{a.actor ?? "System"}</TableCell><TableCell>{a.action}</TableCell><TableCell className="max-w-xs truncate text-xs text-muted-foreground">{JSON.stringify(a.metadata)}</TableCell></TableRow>)}
              {data.audit.length === 0 && <TableRow><TableCell colSpan={4} className="text-muted-foreground">No activity yet.</TableCell></TableRow>}</TableBody>
          </Table></CardContent></Card>
        </TabsContent>
      </Tabs>
      <Dialog open={Boolean(editing)} onOpenChange={(next) => !next && setEditing(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Edit student placement</DialogTitle></DialogHeader>
          {editing && <div className="space-y-4">
            <div className="flex items-center gap-3 rounded-xl border p-3"><StudentPhoto path={editing.photo_url} name={editing.full_name} className="size-16" /><div><p className="font-medium">{editing.full_name}</p><p className="text-sm text-muted-foreground">{editing.usn} · {editing.branch}</p></div></div>
            <div className="space-y-2"><Label>Block</Label><Select value={editBlock} onValueChange={(value) => { setEditBlock(value); setEditRoom(""); }}><SelectTrigger><SelectValue placeholder="Select block" /></SelectTrigger><SelectContent>{placements.blocks.map((b) => <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>)}</SelectContent></Select></div>
            <div className="space-y-2"><Label>Room</Label><Select value={editRoom} onValueChange={setEditRoom}><SelectTrigger><SelectValue placeholder="Select room" /></SelectTrigger><SelectContent>{placements.rooms.filter((r) => r.block_id === editBlock).map((r) => <SelectItem key={r.id} value={r.id}>{r.room_number} · Floor {r.floor}</SelectItem>)}</SelectContent></Select></div>
            <div className="space-y-2"><Label htmlFor="student-year">Year</Label><Input id="student-year" type="number" min={1} max={6} value={editYear} onChange={(e) => setEditYear(e.target.value)} /></div>
            <div className="space-y-2"><Label htmlFor="student-photo">Replace photograph</Label><Input id="student-photo" type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setEditPhoto(e.target.files?.[0] ?? null)} /><p className="text-xs text-muted-foreground">Name, USN, contacts, email, and branch stay locked to the verified import.</p></div>
            <Button className="w-full" disabled={saving} onClick={() => void saveStudent()}>{saving ? "Saving…" : "Save changes"}</Button>
          </div>}
        </DialogContent>
      </Dialog>
    </div>
  );
}
