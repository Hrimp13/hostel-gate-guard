import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { rpc } from "@/lib/hpms-data";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

type Block = { id: string; name: string; code: string; floors: number; rooms_per_floor: number };

export function useBlocks() {
  return useQuery({ queryKey: ["blocks-full"], queryFn: async () => {
    const { data, error } = await supabase.from("hostel_blocks").select("id,name,code,floors,rooms_per_floor").order("name");
    if (error) throw error;
    return (data ?? []) as Block[];
  } });
}

/** Chief Warden: add, rename, and remove hostel blocks. */
export function BlocksManager() {
  const qc = useQueryClient();
  const { data: blocks = [] } = useBlocks();
  const [edit, setEdit] = useState<Partial<Block> | null>(null);
  const [saving, setSaving] = useState(false);

  async function save() {
    if (!edit) return;
    setSaving(true);
    try {
      await rpc("hpms_save_block", { _id: edit.id ?? null, _name: edit.name ?? "", _code: edit.code ?? "", _floors: Number(edit.floors ?? 1), _rooms_per_floor: Number(edit.rooms_per_floor ?? 10) });
      toast.success("Block saved"); setEdit(null); await qc.invalidateQueries();
    } catch (e) { toast.error((e as Error).message); } finally { setSaving(false); }
  }
  async function remove(b: Block) {
    if (!window.confirm(`Delete ${b.name}? Its rooms will be removed too.`)) return;
    try { await rpc("hpms_delete_block", { _id: b.id }); toast.success("Block deleted"); await qc.invalidateQueries(); }
    catch (e) { toast.error((e as Error).message); }
  }

  return (
    <Card className="rounded-2xl">
      <CardHeader className="flex flex-row items-center justify-between"><CardTitle>Hostel blocks ({blocks.length})</CardTitle>
        <Button className="gap-2" onClick={() => setEdit({ name: "", code: "", floors: 3, rooms_per_floor: 10 })}><Plus className="size-4" /> Add block</Button></CardHeader>
      <CardContent className="overflow-x-auto"><Table>
        <TableHeader><TableRow><TableHead>Name</TableHead><TableHead>Code</TableHead><TableHead>Floors</TableHead><TableHead>Rooms per floor</TableHead><TableHead>Total rooms</TableHead><TableHead className="text-right">Actions</TableHead></TableRow></TableHeader>
        <TableBody>{blocks.map((b) => <TableRow key={b.id}><TableCell>{b.name}</TableCell><TableCell>{b.code}</TableCell><TableCell>{b.floors}</TableCell><TableCell>{b.rooms_per_floor}</TableCell><TableCell>{b.floors * b.rooms_per_floor}</TableCell>
          <TableCell className="text-right"><Button variant="ghost" size="icon" aria-label={`Edit ${b.name}`} onClick={() => setEdit(b)}><Pencil className="size-4" /></Button>
            <Button variant="ghost" size="icon" aria-label={`Delete ${b.name}`} onClick={() => void remove(b)}><Trash2 className="size-4 text-destructive" /></Button></TableCell></TableRow>)}</TableBody>
      </Table></CardContent>
      <Dialog open={Boolean(edit)} onOpenChange={(o) => !o && setEdit(null)}>
        <DialogContent><DialogHeader><DialogTitle>{edit?.id ? "Edit block" : "Add block"}</DialogTitle></DialogHeader>
          {edit && <div className="space-y-4">
            <div className="space-y-2"><Label htmlFor="bn">Block name</Label><Input id="bn" value={edit.name ?? ""} onChange={(e) => setEdit({ ...edit, name: e.target.value })} placeholder="G Block" /></div>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-2"><Label htmlFor="bc">Code</Label><Input id="bc" value={edit.code ?? ""} onChange={(e) => setEdit({ ...edit, code: e.target.value })} placeholder="G" /></div>
              <div className="space-y-2"><Label htmlFor="bf">Floors</Label><Input id="bf" type="number" min={1} max={30} value={edit.floors ?? 1} onChange={(e) => setEdit({ ...edit, floors: Number(e.target.value) })} /></div>
              <div className="space-y-2"><Label htmlFor="br">Rooms per floor</Label><Input id="br" type="number" min={1} max={200} value={edit.rooms_per_floor ?? 10} onChange={(e) => setEdit({ ...edit, rooms_per_floor: Number(e.target.value) })} /></div>
            </div>
            <Button className="w-full" disabled={saving} onClick={() => void save()}>{saving ? "Saving…" : "Save"}</Button>
          </div>}
        </DialogContent>
      </Dialog>
    </Card>
  );
}

/** Student: update own block, room, floor and year (e.g. at the start of a new year). */
export function StudentPlacementDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const qc = useQueryClient();
  const { data: blocks = [] } = useBlocks();
  const { data: me } = useQuery({ queryKey: ["my-placement"], enabled: open, queryFn: async () => {
    const { data: u } = await supabase.auth.getUser();
    const { data } = await supabase.from("students").select("block_id,floor,year,rooms(room_number)").eq("user_id", u.user?.id ?? "").maybeSingle();
    return data as { block_id: string | null; floor: number; year: number; rooms: { room_number: string } | null } | null;
  } });
  const [block, setBlock] = useState<string | null>(null);
  const [room, setRoom] = useState<string | null>(null);
  const [floor, setFloor] = useState<string | null>(null);
  const [year, setYear] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const b = block ?? me?.block_id ?? "";
  const r = room ?? me?.rooms?.room_number ?? "";
  const f = floor ?? String(me?.floor ?? 0);
  const y = year ?? String(me?.year ?? 1);

  async function save() {
    if (!b || !r.trim()) { toast.error("Select a block and enter your room number"); return; }
    setSaving(true);
    try {
      await rpc("hpms_update_my_placement", { _block: b, _room_number: r, _floor: Number(f), _year: Number(y) });
      toast.success("Your block and room were updated"); onOpenChange(false);
      setBlock(null); setRoom(null); setFloor(null); setYear(null); await qc.invalidateQueries();
    } catch (e) { toast.error((e as Error).message); } finally { setSaving(false); }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent><DialogHeader><DialogTitle>Settings — my room</DialogTitle></DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2"><Label>Block</Label><Select value={b} onValueChange={setBlock}><SelectTrigger><SelectValue placeholder="Select block" /></SelectTrigger>
            <SelectContent>{blocks.map((x) => <SelectItem key={x.id} value={x.id}>{x.name}</SelectItem>)}</SelectContent></Select></div>
          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-2"><Label htmlFor="rn">Room</Label><Input id="rn" value={r} onChange={(e) => setRoom(e.target.value)} placeholder="A-203" /></div>
            <div className="space-y-2"><Label htmlFor="fl">Floor</Label><Input id="fl" type="number" min={0} value={f} onChange={(e) => setFloor(e.target.value)} /></div>
            <div className="space-y-2"><Label htmlFor="yr">Year</Label><Input id="yr" type="number" min={1} max={6} value={y} onChange={(e) => setYear(e.target.value)} /></div>
          </div>
          <p className="text-xs text-muted-foreground">Wardens and the Chief Warden see the change right away. Your name, USN and parent number stay as issued.</p>
          <Button className="w-full" disabled={saving} onClick={() => void save()}>{saving ? "Saving…" : "Save"}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
