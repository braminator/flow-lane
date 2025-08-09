import { useMemo, useState } from "react";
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
import { DndContext, DragEndEvent, closestCenter } from "@dnd-kit/core";
import { arrayMove, SortableContext, rectSortingStrategy, useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical } from "lucide-react";

const statuses: Status[] = ["planned", "in-progress", "completed", "at-risk", "blocked"];

export default function RoadmapPage() {
  const [items, setItems] = useState<RoadmapItem[]>(sampleRoadmapItems);
  const [search, setSearch] = useState("");
  const [activeStatuses, setActiveStatuses] = useState<Status[]>(statuses);
  const [visibleTeams, setVisibleTeams] = useState<string[]>(teams.map(t => t.name));
  const [zoom, setZoom] = useState<Zoom>("month");
  const [modalItem, setModalItem] = useState<RoadmapItem | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  // widgets ordering
  type WidgetKey = "calendar" | "legend" | "teams" | "stats";
  const [widgetOrder, setWidgetOrder] = useState<WidgetKey[]>(["calendar", "legend", "teams", "stats"]);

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

  const onDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = widgetOrder.findIndex((w) => w === active.id);
    const newIndex = widgetOrder.findIndex((w) => w === over.id);
    setWidgetOrder((prev) => arrayMove(prev, oldIndex, newIndex));
  };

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

      {/* Timeline first */}
      <section className="container mx-auto py-4 animate-enter">
        <Timeline
          items={filtered}
          teams={teams}
          zoom={zoom}
          visibleTeams={visibleTeams}
          onItemUpdate={onItemUpdate}
          onItemClick={onItemClick}
        />
      </section>

      {/* Reorderable widgets grid */}
      <section className="container mx-auto pb-8">
        <DndContext collisionDetection={closestCenter} onDragEnd={onDragEnd}>
          <SortableContext items={widgetOrder} strategy={rectSortingStrategy}>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
              {widgetOrder.map((key) => (
                <SortableWidget key={key} id={key}>
                  {key === "calendar" && (
                    <Card className="shadow-soft">
                      <WidgetHeader title="Mini Calendar" />
                      <CardContent>
                        <Calendar mode="single" selected={new Date()} className={cn("p-3 pointer-events-auto")} />
                      </CardContent>
                    </Card>
                  )}
                  {key === "legend" && (
                    <Card className="shadow-soft">
                      <WidgetHeader title="Legend" />
                      <CardContent className="flex flex-col gap-2 text-sm">
                        <LegendItem colorClass="bg-primary" label="In Progress" />
                        <LegendItem colorClass="bg-secondary" label="Planned" />
                        <LegendItem colorClass="bg-[hsl(var(--success))]" label="Completed" />
                        <LegendItem colorClass="bg-[hsl(var(--warning))]" label="At Risk" />
                        <LegendItem colorClass="bg-destructive" label="Blocked" />
                      </CardContent>
                    </Card>
                  )}
                  {key === "teams" && (
                    <Card className="shadow-soft">
                      <WidgetHeader title="Teams" />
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
                  )}
                  {key === "stats" && (
                    <Card className="shadow-soft">
                      <WidgetHeader title="Quick Stats" />
                      <CardContent className="text-sm">
                        <div className="flex justify-between"><span>Total</span><span>{stats.total}</span></div>
                        <Separator className="my-2" />
                        <div className="flex justify-between"><span>Completed</span><span>{stats.completed}</span></div>
                        <div className="flex justify-between"><span>In Progress</span><span>{stats.inProgress}</span></div>
                      </CardContent>
                    </Card>
                  )}
                </SortableWidget>
              ))}
            </div>
          </SortableContext>
        </DndContext>
      </section>

      <ItemModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        item={modalItem}
        onSave={onItemUpdate}
      />
    </div>
  );
}

function WidgetHeader({ title }: { title: string }) {
  return (
    <CardHeader className="flex flex-row items-center justify-between py-3">
      <CardTitle className="text-sm">{title}</CardTitle>
      <GripVertical className="h-4 w-4 text-muted-foreground" aria-hidden />
    </CardHeader>
  );
}

function SortableWidget({ id, children }: { id: string; children: React.ReactNode }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });
  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.85 : 1,
  };

  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners} className="cursor-grab">
      {children}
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
