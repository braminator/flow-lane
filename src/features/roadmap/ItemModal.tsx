import { useEffect, useState } from "react";
import { format } from "date-fns";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import type { RoadmapItem, Status, Priority } from "./types";

interface ItemModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item?: RoadmapItem | null;
  onSave: (item: RoadmapItem) => void;
}

const statusOptions: Status[] = ["planned", "in-progress", "completed", "at-risk", "blocked"];
const priorityOptions: Priority[] = ["low", "medium", "high", "critical"];

export function ItemModal({ open, onOpenChange, item, onSave }: ItemModalProps) {
  const [draft, setDraft] = useState<RoadmapItem | null>(item ?? null);

  useEffect(() => {
    setDraft(item ?? null);
  }, [item]);

  if (!draft) return null;

  const setField = <K extends keyof RoadmapItem>(key: K, val: RoadmapItem[K]) =>
    setDraft({ ...draft, [key]: val });

  const onSubmit = () => {
    if (!draft.title.trim()) return;
    onSave(draft);
    onOpenChange(false);
  };

  const parseTags = (v: string) => v.split(",").map(t => t.trim()).filter(Boolean);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="text-xl">Edit Roadmap Item</DialogTitle>
          <DialogDescription>Update details and schedule</DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-3">
            <div>
              <Label htmlFor="title">Title</Label>
              <Input id="title" value={draft.title} onChange={e => setField("title", e.target.value)} />
            </div>
            <div>
              <Label htmlFor="team">Team</Label>
              <Input id="team" value={draft.team} onChange={e => setField("team", e.target.value)} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Start Date</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className="w-full justify-start">
                      {format(new Date(draft.startDate), "PPP")}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={new Date(draft.startDate)}
                      onSelect={(d) => d && setField("startDate", d.toISOString().slice(0,10))}
                      initialFocus
                      className={cn("p-3 pointer-events-auto")}
                    />
                  </PopoverContent>
                </Popover>
              </div>
              <div>
                <Label>End Date</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className="w-full justify-start">
                      {format(new Date(draft.endDate), "PPP")}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={new Date(draft.endDate)}
                      onSelect={(d) => d && setField("endDate", d.toISOString().slice(0,10))}
                      initialFocus
                      className={cn("p-3 pointer-events-auto")}
                    />
                  </PopoverContent>
                </Popover>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Status</Label>
                <select
                  className="w-full rounded-md border bg-background px-3 py-2"
                  value={draft.status}
                  onChange={(e) => setField("status", e.target.value as Status)}
                >
                  {statusOptions.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <Label>Priority</Label>
                <select
                  className="w-full rounded-md border bg-background px-3 py-2"
                  value={draft.priority}
                  onChange={(e) => setField("priority", e.target.value as Priority)}
                >
                  {priorityOptions.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <Label htmlFor="desc">Description</Label>
              <Textarea id="desc" rows={6} value={draft.description ?? ""} onChange={(e) => setField("description", e.target.value)} />
            </div>
            <div>
              <Label>Progress: {draft.progress}%</Label>
              <Slider value={[draft.progress]} onValueChange={(v) => setField("progress", v[0] ?? 0)} />
            </div>
            <div>
              <Label htmlFor="tags">Tags (comma separated)</Label>
              <Input id="tags" value={(draft.tags ?? []).join(", ")} onChange={(e) => setField("tags", parseTags(e.target.value))} />
              {draft.tags && draft.tags.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-2">
                  {draft.tags.map((t) => (
                    <span key={t} className="rounded-full bg-secondary/20 text-secondary-foreground px-2 py-1 text-xs">
                      {t}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <DialogFooter className="mt-4">
          <Button variant="secondary" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={onSubmit}>Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
