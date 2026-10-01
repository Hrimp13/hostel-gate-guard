import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { deleteStaff, saveStaff } from "@/lib/admin.functions";
import { supabase } from "@/integrations/supabase/client";

export type StaffRow = { id: string; full_name: string; email?: string; phone: string; status: string; username: string | null; blocks?: string | null };
type Form = { id?: string; full_name: string; username: string; email: string; phone: string; status: "active" | "disabled"; password: string; block_ids: string[] };

export function StaffManager({ kind, rows, blocks }: { kind: "warden" | "watchman"; rows: StaffRow[]; blocks: { id: string; name: string }[] }) {
  const qc = useQueryClient();
  const save = useServerFn(saveStaff);
  const remove = useServerFn(deleteStaff);
  const [form, setForm] = useState<Form | null>(null);
  const [deleting, setDeleting] = useState<StaffRow | null>(null);
  const [busy, setBusy] = useState(false);
  const label = kind === "warden" ? "Warden" : "Security staff";

  async function open(row?: StaffRow) {
    if (!row) return setForm({ full_name: "", username: "", email: "", phone: "", status: "active", password: "", block_ids: [] });
    let block_ids: string[] = [];
    if (kind === "warden") {
      const { data } = await supabase.from("warden_blocks").select("block_id").eq("warden_id", row.id);
      block_ids = (data ?? []).map((b) => b.block_id);
    }
    setForm({ id: row.id, full_name: row.full_name, username: row.username ?? "", email: row.email ?? `${row.username}@hpms.local`, phone: row.phone === "0000000000" ? "" : row.phone, status: row.status === "disabled" ? "disabled" : "active", password: "", block_ids });
  }

  async function submit() {
    if (!form) return;
    setBusy(true);
    try {
      await save({ data: { kind, ...form, block_ids: kind === "warden" ? form.block_ids : undefined } });
      toast.success(`${label} ${form.id ? "updated" : "added"}`);
      setForm(null); void qc.invalidateQueries();
    } catch (e) { toast.error((e as Error).message); } finally { setBusy(false); }
  }

  async function confirmDelete() {
    if (!deleting) return;
    try { await remove({ data: { kind, id: deleting.id } }); toast.success(`${label} removed`); void qc.invalidateQueries(); }
    catch (e) { toast.error((e as Error).message); } finally { setDeleting(null); }
  }

  return (
    <Card className="rounded-2xl">
      <CardHeader className="flex flex-row items-center justify-between"><CardTitle>{kind === "warden" ? "Wardens" : "Security staff"}</CardTitle>
        <Button size="sm" className="gap-2" onClick={() => void open()}><Plus className="size-4" /> Add {label.toLowerCase()}</Button></CardHeader>
      <CardContent className="overflow-x-auto"><Table>
        <TableHeader><TableRow><TableHead>Name</TableHead><TableHead>Username</TableHead>{kind === "warden" && <TableHead>Blocks</TableHead>}<TableHead>Phone</TableHead><TableHead>Status</TableHead><TableHead className="text-right">Actions</TableHead></TableRow></TableHeader>
        <TableBody>{rows.map((r) => (
          <TableRow key={r.id}>
            <TableCell>{r.full_name}</TableCell><TableCell>{r.username}</TableCell>{kind === "warden" && <TableCell>{r.blocks ?? "—"}</TableCell>}
            <TableCell>{r.phone}</TableCell><TableCell><Badge variant={r.status === "active" ? "secondary" : "destructive"}>{r.status}</Badge></TableCell>
            <TableCell className="text-right"><Button variant="ghost" size="icon" aria-label={`Edit ${r.full_name}`} onClick={() => void open(r)}><Pencil className="size-4" /></Button>
              <Button variant="ghost" size="icon" aria-label={`Remove ${r.full_name}`} onClick={() => setDeleting(r)}><Trash2 className="size-4 text-destructive" /></Button></TableCell>
          </TableRow>))}
          {rows.length === 0 && <TableRow><TableCell colSpan={6} className="text-muted-foreground">None yet.</TableCell></TableRow>}
        </TableBody></Table></CardContent>

      <Dialog open={Boolean(form)} onOpenChange={(o) => !o && setForm(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{form?.id ? `Edit ${label.toLowerCase()}` : `Add ${label.toLowerCase()}`}</DialogTitle></DialogHeader>
          {form && <div className="space-y-3">
            <div className="space-y-1"><Label>Name {kind === "watchman" && "/ shift"}</Label><Input value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} /></div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1"><Label>Username</Label><Input value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} /></div>
              <div className="space-y-1"><Label>Phone</Label><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
            </div>
            <div className="space-y-1"><Label>Email (used for password recovery)</Label><Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
            <div className="space-y-1"><Label>{form.id ? "New password (leave blank to keep)" : "Temporary password"}</Label><Input type="text" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="At least 8 characters" />
              <p className="text-xs text-muted-foreground">They will be asked to change it on next sign-in.</p></div>
            <div className="space-y-1"><Label>Status</Label><Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v as Form["status"] })}><SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="active">Active</SelectItem><SelectItem value="disabled">Disabled (cannot sign in)</SelectItem></SelectContent></Select></div>
            {kind === "warden" && <div className="space-y-2"><Label>Blocks</Label><div className="grid grid-cols-3 gap-2">{blocks.map((b) => (
              <label key={b.id} className="flex items-center gap-2 text-sm"><Checkbox checked={form.block_ids.includes(b.id)} onCheckedChange={(c) => setForm({ ...form, block_ids: c ? [...form.block_ids, b.id] : form.block_ids.filter((x) => x !== b.id) })} />{b.name}</label>))}</div></div>}
          </div>}
          <DialogFooter><Button disabled={busy} onClick={() => void submit()}>{busy ? "Saving…" : "Save"}</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={Boolean(deleting)} onOpenChange={(o) => !o && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader><AlertDialogTitle>Remove {deleting?.full_name}?</AlertDialogTitle>
            <AlertDialogDescription>Their account will be deleted and they will no longer be able to sign in. This cannot be undone.</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel>Keep</AlertDialogCancel><AlertDialogAction onClick={() => void confirmDelete()}>Remove</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
