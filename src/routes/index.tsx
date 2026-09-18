import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowUpRight,
  Bell,
  Building2,
  ChevronDown,
  ClipboardCheck,
  FileSpreadsheet,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  MoreHorizontal,
  QrCode,
  Search,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  UserRound,
  UsersRound,
  X,
} from "lucide-react";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Chief Warden Dashboard | HPMS" },
      {
        name: "description",
        content: "Manage hostel permissions, students, wardens, and gate activity from HPMS.",
      },
      { property: "og:title", content: "Chief Warden Dashboard | HPMS" },
      {
        property: "og:description",
        content: "A clear operational view of hostel permissions and campus movement.",
      },
    ],
  }),
  component: Index,
});

type NavItem = {
  label: string;
  icon: typeof LayoutDashboard;
  count?: string;
};

const primaryNavigation: NavItem[] = [
  { label: "Dashboard", icon: LayoutDashboard },
  { label: "Permissions", icon: ClipboardCheck, count: "12" },
  { label: "Students", icon: GraduationCap },
  { label: "Wardens", icon: ShieldCheck },
  { label: "Hostel blocks", icon: Building2 },
];

const operationsNavigation: NavItem[] = [
  { label: "Gate activity", icon: QrCode, count: "3" },
  { label: "Reports", icon: FileSpreadsheet },
  { label: "Audit logs", icon: SlidersHorizontal },
];

const requests = [
  { name: "Ananya Rao", usn: "1BY22CS014", type: "Outing", destination: "City Centre Mall", time: "Today, 4:30 PM", status: "Pending", tone: "warning" },
  { name: "Rohan Mehta", usn: "1BY21EC087", type: "Home going", destination: "Mysuru", time: "Tomorrow, 6:00 AM", status: "Approved", tone: "success" },
  { name: "Meera Nair", usn: "1BY23IS042", type: "Medical", destination: "Manipal Hospital", time: "Today, 2:00 PM", status: "Review", tone: "info" },
  { name: "Arjun Kulkarni", usn: "1BY22ME106", type: "Outing", destination: "Indiranagar", time: "Today, 5:15 PM", status: "Pending", tone: "warning" },
];

const blocks = [
  { name: "Block A", meta: "Boys · 4 floors", occupied: 184, capacity: 240, accent: "bg-primary" },
  { name: "Block B", meta: "Girls · 3 floors", occupied: 142, capacity: 180, accent: "bg-chart-2" },
  { name: "Block C", meta: "Boys · 4 floors", occupied: 216, capacity: 240, accent: "bg-chart-4" },
];

function Index() {
  const [activeItem, setActiveItem] = useState("Dashboard");
  const [search, setSearch] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);
  const filteredRequests = useMemo(
    () => requests.filter((request) => `${request.name} ${request.usn} ${request.destination}`.toLowerCase().includes(search.toLowerCase())),
    [search],
  );

  const navigation = (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 px-6 py-7">
        <div className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
          <ShieldCheck className="size-5" />
        </div>
        <div>
          <p className="text-[15px] font-bold tracking-tight text-foreground">HPMS</p>
          <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-muted-foreground">Hostel operations</p>
        </div>
      </div>

      <div className="px-3">
        <p className="px-3 pb-2 text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Workspace</p>
        <nav className="space-y-1" aria-label="Workspace navigation">
          {primaryNavigation.map((item) => (
            <NavButton key={item.label} item={item} active={activeItem === item.label} onClick={() => { setActiveItem(item.label); setMobileOpen(false); }} />
          ))}
        </nav>
      </div>

      <div className="mt-8 px-3">
        <p className="px-3 pb-2 text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Operations</p>
        <nav className="space-y-1" aria-label="Operations navigation">
          {operationsNavigation.map((item) => (
            <NavButton key={item.label} item={item} active={activeItem === item.label} onClick={() => { setActiveItem(item.label); setMobileOpen(false); }} />
          ))}
        </nav>
      </div>

      <div className="mt-auto px-3 pb-5">
        <div className="mb-4 rounded-xl border border-primary/10 bg-primary/5 p-4">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-xs font-semibold text-primary">System status</span>
            <span className="size-2 rounded-full bg-chart-2" />
          </div>
          <p className="text-xs leading-5 text-muted-foreground">All services are running normally.</p>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-primary/10"><div className="h-full w-[96%] rounded-full bg-primary" /></div>
        </div>
        <button type="button" className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground">
          <Settings className="size-4" />
          Settings
        </button>
        <button type="button" className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground">
          <LogOut className="size-4" />
          Sign out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-muted/40 text-foreground">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[250px] border-r bg-card lg:block">{navigation}</aside>
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="w-[280px] p-0">
          <SheetTitle className="sr-only">HPMS navigation</SheetTitle>{navigation}
        </SheetContent>
      </Sheet>

      <main className="lg:pl-[250px]">
        <header className="sticky top-0 z-20 flex h-[72px] items-center justify-between border-b bg-card/95 px-4 backdrop-blur-sm sm:px-7 lg:px-10">
          <div className="flex items-center gap-3">
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Open navigation"><Menu className="size-5" /></Button>
            </SheetTrigger>
            <div className="hidden items-center gap-2 text-sm text-muted-foreground sm:flex"><span>Workspace</span><span>/</span><span className="font-medium text-foreground">{activeItem}</span></div>
            <span className="text-sm font-semibold sm:hidden">{activeItem}</span>
          </div>
          <div className="flex items-center gap-2 sm:gap-4">
            <div className="relative hidden w-[250px] md:block">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search requests..." className="h-9 border-0 bg-muted/70 pl-9 shadow-none focus-visible:ring-1" />
            </div>
            <Button variant="ghost" size="icon" className="relative" aria-label="Notifications"><Bell className="size-[18px]" /><span className="absolute right-1.5 top-1.5 size-1.5 rounded-full bg-destructive" /></Button>
            <div className="hidden h-7 w-px bg-border sm:block" />
            <div className="flex items-center gap-2.5">
              <Avatar className="size-9 bg-primary/10"><AvatarFallback className="bg-primary/10 text-xs font-bold text-primary">CW</AvatarFallback></Avatar>
              <div className="hidden text-left sm:block"><p className="text-sm font-semibold">Dr. Kavita Menon</p><p className="text-[11px] text-muted-foreground">Chief Warden</p></div>
              <ChevronDown className="hidden size-4 text-muted-foreground sm:block" />
            </div>
          </div>
        </header>

        <div className="mx-auto max-w-[1500px] px-4 py-7 sm:px-7 lg:px-10 lg:py-9">
          <div className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div>
              <p className="mb-2 text-sm font-medium text-primary">Friday, 18 September 2026</p>
              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Good morning, Dr. Menon</h1>
              <p className="mt-1.5 text-sm text-muted-foreground">Here’s what’s happening across your campus today.</p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" className="gap-2"><FileSpreadsheet className="size-4" />Import data</Button>
              <Button className="gap-2"><UsersRound className="size-4" />Add user</Button>
            </div>
          </div>

          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Overview metrics">
            <MetricCard label="Total students" value="1,284" detail="Across 3 hostel blocks" icon={GraduationCap} accent="primary" />
            <MetricCard label="Pending requests" value="12" detail="4 need attention today" icon={ClipboardCheck} accent="warning" />
            <MetricCard label="Currently outside" value="38" detail="6 returning after 7 PM" icon={QrCode} accent="info" />
            <MetricCard label="Late returns" value="06" detail="2 more than yesterday" icon={AlertCircle} accent="danger" />
          </section>

          <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.65fr)_minmax(320px,1fr)]">
            <Card className="overflow-hidden shadow-sm">
              <CardHeader className="flex-row items-center justify-between border-b px-5 py-4 sm:px-6">
                <div><CardTitle className="text-base">Recent permission requests</CardTitle><p className="mt-1 text-xs text-muted-foreground">Review and action the latest student submissions.</p></div>
                <Button variant="ghost" size="sm" className="gap-1.5 text-primary">View all <ArrowUpRight className="size-3.5" /></Button>
              </CardHeader>
              <CardContent className="p-0">
                <div className="hidden grid-cols-[1.4fr_1fr_1.2fr_0.9fr_auto] gap-4 border-b bg-muted/30 px-6 py-3 text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground md:grid"><span>Student</span><span>Type</span><span>Destination</span><span>Timing</span><span /></div>
                {filteredRequests.length === 0 ? <div className="px-6 py-12 text-center text-sm text-muted-foreground">No requests match your search.</div> : filteredRequests.map((request) => <RequestRow key={request.usn} request={request} />)}
              </CardContent>
            </Card>

            <Card className="shadow-sm">
              <CardHeader className="flex-row items-center justify-between px-5 py-4 sm:px-6"><div><CardTitle className="text-base">Hostel occupancy</CardTitle><p className="mt-1 text-xs text-muted-foreground">326 rooms · 78% occupied</p></div><Button variant="ghost" size="icon" aria-label="More occupancy options"><MoreHorizontal className="size-4" /></Button></CardHeader>
              <CardContent className="space-y-5 px-5 pb-5 sm:px-6">
                {blocks.map((block) => <div key={block.name}><div className="mb-2 flex items-end justify-between"><div><p className="text-sm font-semibold">{block.name}</p><p className="text-xs text-muted-foreground">{block.meta}</p></div><p className="text-sm font-bold">{block.occupied}<span className="font-normal text-muted-foreground">/{block.capacity}</span></p></div><div className="h-2 overflow-hidden rounded-full bg-muted"><div className={`h-full rounded-full ${block.accent}`} style={{ width: `${(block.occupied / block.capacity) * 100}%` }} /></div></div>)}
                <div className="mt-2 flex items-center gap-3 border-t pt-4 text-xs text-muted-foreground"><span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-chart-2" />Available rooms</span><span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-muted-foreground/30" />Occupied</span></div>
              </CardContent>
            </Card>
          </div>

          <section className="mt-6 grid gap-6 lg:grid-cols-[1.35fr_1fr_1fr]">
            <Card className="bg-primary text-primary-foreground shadow-sm"><CardContent className="flex h-full min-h-[180px] flex-col justify-between p-6"><div><div className="mb-4 flex size-10 items-center justify-center rounded-lg bg-primary-foreground/15"><QrCode className="size-5" /></div><h2 className="text-lg font-semibold">Gate activity</h2><p className="mt-1 max-w-[270px] text-sm leading-5 text-primary-foreground/70">Monitor every active pass and keep your security team informed.</p></div><Button variant="secondary" size="sm" className="mt-5 w-fit gap-2">Open gate monitor <ArrowUpRight className="size-3.5" /></Button></CardContent></Card>
            <Card className="shadow-sm"><CardContent className="flex min-h-[180px] flex-col justify-between p-6"><div><div className="mb-4 flex items-center justify-between"><div className="flex size-10 items-center justify-center rounded-lg bg-chart-2/10 text-chart-2"><UserRound className="size-5" /></div><span className="text-xs font-medium text-chart-2">+8.4%</span></div><h2 className="text-2xl font-bold">1,246</h2><p className="mt-1 text-sm text-muted-foreground">Active student profiles</p></div><Button variant="ghost" size="sm" className="-ml-3 w-fit gap-1.5 px-3 text-primary">Manage directory <ArrowUpRight className="size-3.5" /></Button></CardContent></Card>
            <Card className="shadow-sm"><CardContent className="flex min-h-[180px] flex-col justify-between p-6"><div><div className="mb-4 flex items-center justify-between"><div className="flex size-10 items-center justify-center rounded-lg bg-chart-4/10 text-chart-4"><Bell className="size-5" /></div><Badge variant="secondary" className="bg-chart-4/10 text-chart-4">New</Badge></div><h2 className="text-2xl font-bold">03</h2><p className="mt-1 text-sm text-muted-foreground">Unread notifications</p></div><Button variant="ghost" size="sm" className="-ml-3 w-fit gap-1.5 px-3 text-primary">View notifications <ArrowUpRight className="size-3.5" /></Button></CardContent></Card>
          </section>
        </div>
      </main>
    </div>
  );
}

function NavButton({ item, active, onClick }: { item: NavItem; active: boolean; onClick: () => void }) {
  const Icon = item.icon;
  return <button type="button" onClick={onClick} className={`group flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${active ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:bg-muted hover:text-foreground"}`}><Icon className="size-[17px]" /><span className="flex-1 text-left">{item.label}</span>{item.count && <span className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${active ? "bg-primary-foreground/15 text-primary-foreground" : "bg-muted text-muted-foreground"}`}>{item.count}</span>}</button>;
}

function MetricCard({ label, value, detail, icon: Icon, accent }: { label: string; value: string; detail: string; icon: typeof GraduationCap; accent: "primary" | "warning" | "info" | "danger" }) {
  const accents = { primary: "bg-primary/10 text-primary", warning: "bg-chart-4/10 text-chart-4", info: "bg-chart-2/10 text-chart-2", danger: "bg-destructive/10 text-destructive" };
  return <Card className="shadow-sm"><CardContent className="p-5"><div className="flex items-start justify-between"><div><p className="text-sm text-muted-foreground">{label}</p><p className="mt-2 text-2xl font-bold tracking-tight">{value}</p></div><div className={`flex size-10 items-center justify-center rounded-lg ${accents[accent]}`}><Icon className="size-5" /></div></div><p className="mt-4 text-xs text-muted-foreground">{detail}</p></CardContent></Card>;
}

function RequestRow({ request }: { request: (typeof requests)[number] }) {
  const statusClass = request.tone === "success" ? "bg-chart-2/10 text-chart-2" : request.tone === "info" ? "bg-primary/10 text-primary" : "bg-chart-4/10 text-chart-4";
  return <div className="grid gap-3 border-b px-5 py-4 last:border-b-0 sm:px-6 md:grid-cols-[1.4fr_1fr_1.2fr_0.9fr_auto] md:items-center md:gap-4"><div className="flex items-center gap-3"><Avatar className="size-9 bg-primary/10"><AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">{request.name.split(" ").map((part) => part[0]).join("")}</AvatarFallback></Avatar><div><p className="text-sm font-semibold">{request.name}</p><p className="text-xs text-muted-foreground">{request.usn}</p></div></div><div className="flex items-center justify-between md:block"><span className="text-xs text-muted-foreground md:hidden">Request type</span><span className="text-sm">{request.type}</span></div><div className="flex items-center justify-between md:block"><span className="text-xs text-muted-foreground md:hidden">Destination</span><span className="text-sm">{request.destination}</span></div><div className="flex items-center justify-between md:block"><span className="text-xs text-muted-foreground md:hidden">Timing</span><span className="text-xs text-muted-foreground">{request.time}</span></div><div className="flex items-center justify-between md:block"><Badge variant="secondary" className={statusClass}>{request.status}</Badge><Button variant="ghost" size="icon" className="md:ml-2" aria-label={`Open ${request.name} request`}><MoreHorizontal className="size-4" /></Button></div></div>;
}
