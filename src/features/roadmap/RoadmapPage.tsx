import { useMemo, useState } from "react";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Calendar } from "@/components/ui/calendar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { sampleRoadmapItems, teams } from "./sampleData";
import type { RoadmapItem, Status } from "./types";
import { Timeline, Zoom } from "./Timeline";
import { ItemModal } from "./ItemModal";
import { cn } from "@/lib/utils";

const statuses: Status[] = ["planned", "in-progress", "completed", "at-risk", "blocked"];

export default function RoadmapPage() {
  const [items, setItems] = useState<RoadmapItem[]>(sampleRoadmapItems);
  const [search, setSearch] = useState("");
  const [activeStatuses, setActiveStatuses] = useState<Status[]>(statuses);
  const [visibleTeams, setVisibleTeams] = useState<string[]>(teams.map(t => t.name));
  const [zoom, setZoom] = useState<Zoom>("month");
  const [modalItem, setModalItem] = useState<RoadmapItem | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter(i => (
      visibleTeams.includes(i.team) &&
      activeStatuses.includes(i.status) &&
      (!q || i.title.toLowerCase().includes(q) || (i.description ?? "").toLowerCase().includes(q))
    ));
  }, [items, search, visibleTeams, activeStatuses]);

  const onItemUpdate = (updated: RoadmapItem) => {
    setItems(prev => prev.map(i => i.id === updated.id ? updated : i));
  };

  const onItemClick = (item: RoadmapItem) => {
    setModalItem(item);
    setModalOpen(true);
  };

  const toggleTeam = (name: string) => {
    setVisibleTeams((prev) => prev.includes(name) ? prev.filter(n => n !== name) : [...prev, name]);
  };

  const toggleStatus = (s: Status) => {
    setActiveStatuses((prev) => prev.includes(s) ? prev.filter(x => x !== s) : [...prev, s]);
  };

  const addNewItem = () => {
    const today = new Date();
    const startISO = today.toISOString().slice(0,10);
    const end = new Date(today); end.setDate(end.getDate() + 30);
    const endISO = end.toISOString().slice(0,10);
    const newItem: RoadmapItem = {
      id: String(Date.now()),
      title: "New Initiative",
      description: "Describe your initiative",
      startDate: startISO,
      endDate: endISO,
      team: teams[0].name,
      status: "planned",
      priority: "medium",
      progress: 0,
      tags: [],
    };
    setItems(prev => [newItem, ...prev]);
  };

  const stats = useMemo(() => {
    const total = items.length;
    const completed = items.filter(i => i.status === "completed").length;
    const inProgress = items.filter(i => i.status === "in-progress").length;
    return { total, completed, inProgress };
  }, [items]);

  return (
    <div className="min-h-screen w-full bg-app">
      <header className="sticky top-0 z-10 border-b backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto flex flex-wrap items-center gap-3 py-3">
          <h1 className="text-lg font-semibold">Timeline Roadmap</h1>
          <div className="ml-auto flex flex-wrap items-center gap-2">
            <div className="w-64">
              <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search initiatives..." />
            </div>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline">Teams</Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-56">
                <DropdownMenuLabel>Filter by Team</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {teams.map(t => (
                  <DropdownMenuCheckboxItem key={t.id} checked={visibleTeams.includes(t.name)} onCheckedChange={() => toggleTeam(t.name)}>
                    <span className="h-2 w-2 rounded-sm mr-2 inline-block" style={{ backgroundColor: t.color }} />
                    {t.name}
                  </DropdownMenuCheckboxItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline">Status</Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-56">
                <DropdownMenuLabel>Status</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {statuses.map(s => (
                  <DropdownMenuCheckboxItem key={s} checked={activeStatuses.includes(s)} onCheckedChange={() => toggleStatus(s)}>
                    {s}
                  </DropdownMenuCheckboxItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            <div className="inline-flex rounded-md border p-1">
              <Button variant={zoom === "month" ? "default" : "ghost"} size="sm" onClick={() => setZoom("month")}>Month</Button>
              <Button variant={zoom === "quarter" ? "default" : "ghost"} size="sm" onClick={() => setZoom("quarter")}>Quarter</Button>
            </div>

            <Button onClick={addNewItem}>Add New Item</Button>
            <Button variant="outline">Export</Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-4 py-4 animate-enter">
        {/* Sidebar */}
        <aside className="space-y-4">
          <Card className="shadow-soft">
            <CardHeader>
              <CardTitle className="text-sm">Mini Calendar</CardTitle>
            </CardHeader>
            <CardContent>
              <Calendar mode="single" selected={new Date()} className={cn("p-3 pointer-events-auto")}/>
            </CardContent>
          </Card>

          <Card className="shadow-soft">
            <CardHeader>
              <CardTitle className="text-sm">Legend</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-2 text-sm">
              <LegendItem colorClass="bg-primary" label="In Progress" />
              <LegendItem colorClass="bg-secondary" label="Planned" />
              <LegendItem colorClass="bg-[hsl(var(--success))]" label="Completed" />
              <LegendItem colorClass="bg-[hsl(var(--warning))]" label="At Risk" />
              <LegendItem colorClass="bg-destructive" label="Blocked" />
            </CardContent>
          </Card>

          <Card className="shadow-soft">
            <CardHeader>
              <CardTitle className="text-sm">Teams</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {teams.map(t => (
                <label key={t.id} className="flex items-center gap-2 text-sm">
                  <Checkbox checked={visibleTeams.includes(t.name)} onCheckedChange={() => toggleTeam(t.name)} />
                  <span className="h-2 w-2 rounded-sm" style={{ backgroundColor: t.color }} />
                  {t.name}
                </label>
              ))}
            </CardContent>
          </Card>

          <Card className="shadow-soft">
            <CardHeader>
              <CardTitle className="text-sm">Quick Stats</CardTitle>
            </CardHeader>
            <CardContent className="text-sm">
              <div className="flex justify-between"><span>Total</span><span>{stats.total}</span></div>
              <Separator className="my-2" />
              <div className="flex justify-between"><span>Completed</span><span>{stats.completed}</span></div>
              <div className="flex justify-between"><span>In Progress</span><span>{stats.inProgress}</span></div>
            </CardContent>
          </Card>
        </aside>

        {/* Timeline */}
        <section className="min-w-0">
          <Timeline
            items={filtered}
            teams={teams}
            zoom={zoom}
            visibleTeams={visibleTeams}
            onItemUpdate={onItemUpdate}
            onItemClick={onItemClick}
          />
        </section>
      </main>

      <ItemModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        item={modalItem}
        onSave={onItemUpdate}
      />
    </div>
  );
}

function LegendItem({ colorClass, label }: { colorClass: string; label: string }) {
  return (
    <div className="flex items-center gap-2">
      <span className={cn("h-3 w-3 rounded-sm", colorClass)} />
      <span>{label}</span>
    </div>
  );
}
