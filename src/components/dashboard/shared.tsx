import { useQuery } from "@tanstack/react-query";
import { Bell } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { rpc, usePhoto } from "@/lib/hpms-data";
import { formatDateTime, STATUS_LABEL } from "@/lib/hpms";

export function StudentPhoto({ path, name, className = "size-10" }: { path: string | null | undefined; name: string; className?: string }) {
  const url = usePhoto(path);
  return (
    <Avatar className={className}>
      {url && <AvatarImage src={url} alt={name} className="object-cover" />}
      <AvatarFallback>{name.split(" ").map((p) => p[0]).join("").slice(0, 2).toUpperCase()}</AvatarFallback>
    </Avatar>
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
