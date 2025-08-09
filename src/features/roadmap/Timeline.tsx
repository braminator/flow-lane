import { useMemo, useRef, useState } from "react";
import { addMonths, differenceInCalendarDays, eachMonthOfInterval, endOfMonth, format, isAfter, isBefore, max, min, startOfDay, startOfMonth, subMonths } from "date-fns";
import { motion } from "framer-motion";
import type { RoadmapItem, Team } from "./types";
import { cn } from "@/lib/utils";


export type Zoom = "month" | "quarter";

interface TimelineProps {
  items: RoadmapItem[];
  teams: Team[];
  zoom: Zoom;
  visibleTeams: string[]; // team names
  onItemUpdate: (item: RoadmapItem) => void;
  onItemClick: (item: RoadmapItem) => void;
}

// Helpers for readable text on colored bars
function hexToRgb(hex: string) {
  const clean = hex.replace('#', '');
  const bigint = parseInt(clean.length === 3 ? clean.split('').map(c => c + c).join('') : clean, 16);
  return { r: (bigint >> 16) & 255, g: (bigint >> 8) & 255, b: bigint & 255 };
}
function relativeLuminance({ r, g, b }: { r: number; g: number; b: number }) {
  const srgb = [r, g, b].map(v => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * srgb[0] + 0.7152 * srgb[1] + 0.0722 * srgb[2];
}
function getReadableTextColor(hex: string) {
  try {
    const L = relativeLuminance(hexToRgb(hex));
    return L > 0.6 ? 'hsl(var(--foreground))' : '#ffffff';
  } catch {
    return '#ffffff';
  }
}

const pxPerDayByZoom: Record<Zoom, number> = {
  month: 8,
  quarter: 3,
};

export function Timeline({ items, teams, zoom, visibleTeams, onItemUpdate, onItemClick }: TimelineProps) {
  const today = startOfDay(new Date());
  const windowStart = useMemo(() => startOfMonth(subMonths(today, 6)), [today]);
  const windowEnd = useMemo(() => endOfMonth(addMonths(today, 6)), [today]);
  const months = useMemo(() => eachMonthOfInterval({ start: windowStart, end: windowEnd }), [windowStart, windowEnd]);
  const totalDays = differenceInCalendarDays(windowEnd, windowStart) + 1;
  const pxPerDay = pxPerDayByZoom[zoom];
  const widthPx = totalDays * pxPerDay;

  const containerRef = useRef<HTMLDivElement>(null);

  const dayToX = (date: Date) => differenceInCalendarDays(date, windowStart) * pxPerDay;
  const clampDate = (date: Date) => min([max([date, windowStart]), windowEnd]);

  return (
    <div className="flex-1 overflow-hidden rounded-lg border bg-card shadow-soft">
      {/* Header - months + grid */}
      <div className="relative border-b bg-background/60 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="relative" style={{ width: widthPx }}>
          {/* Month labels */}
          <div className="flex text-sm text-muted-foreground select-none">
            {months.map((m, idx) => {
              const monthStart = startOfMonth(m);
              const monthEnd = endOfMonth(m);
              const startX = dayToX(monthStart);
              const days = differenceInCalendarDays(monthEnd, monthStart) + 1;
              return (
                <div key={idx} className="border-r" style={{ width: days * pxPerDay }}>
                  <div className="px-3 py-2 font-medium">{format(m, "MMM yyyy")}</div>
                </div>
              );
            })}
          </div>
          {/* Grid lines */}
          <div className="absolute inset-0 pointer-events-none">
            <svg width={widthPx} height={1} className="block" />
            <div className="flex h-full">
              {months.map((m, idx) => {
                const monthStart = startOfMonth(m);
                const monthEnd = endOfMonth(m);
                const days = differenceInCalendarDays(monthEnd, monthStart) + 1;
                return (
                  <div key={idx} className="h-full border-r" style={{ width: days * pxPerDay }} />
                );
              })}
            </div>
          </div>
          {/* Today indicator */}
          {isAfter(today, windowStart) && isBefore(today, windowEnd) && (
            <div className="absolute top-0 bottom-0" style={{ left: dayToX(today) }}>
              <div className="h-full w-[2px] bg-destructive" />
            </div>
          )}
        </div>
      </div>

      {/* Body - lanes */}
      <div ref={containerRef} className="relative overflow-auto">
        <div className="min-w-full" style={{ width: widthPx }}>
          {teams
            .filter((t) => visibleTeams.includes(t.name))
            .map((team) => (
              <Swimlane
                key={team.id}
                team={team}
                items={items.filter((i) => i.team === team.name)}
                pxPerDay={pxPerDay}
                windowStart={windowStart}
                windowEnd={windowEnd}
                onItemUpdate={onItemUpdate}
                onItemClick={onItemClick}
              />
            ))}
        </div>
      </div>
    </div>
  );
}

function Swimlane({ team, items, pxPerDay, windowStart, windowEnd, onItemUpdate, onItemClick }: {
  team: Team;
  items: RoadmapItem[];
  pxPerDay: number;
  windowStart: Date;
  windowEnd: Date;
  onItemUpdate: (item: RoadmapItem) => void;
  onItemClick: (item: RoadmapItem) => void;
}) {
  const height = 80;
  const dayToX = (date: Date) => differenceInCalendarDays(date, windowStart) * pxPerDay;

  return (
    <div className="relative border-b">
      <div className="flex items-center gap-3 px-3 py-2 text-sm font-medium text-foreground/80">
        <div className="h-3 w-3 rounded-sm" style={{ backgroundColor: team.color }} />
        {team.name}
      </div>
      <div className="relative" style={{ height }}>
        {items.map((item) => {
          const start = startOfDay(new Date(item.startDate));
          const end = startOfDay(new Date(item.endDate));
          const left = dayToX(start);
          const width = Math.max((differenceInCalendarDays(end, start) + 1) * pxPerDay, 24);
          return (
            <ItemBar
              key={item.id}
              item={item}
              teamColor={team.color}
              left={left}
              width={width}
              laneHeight={height}
              pxPerDay={pxPerDay}
              windowStart={windowStart}
              windowEnd={windowEnd}
              onItemUpdate={onItemUpdate}
              onItemClick={onItemClick}
            />
          );
        })}
      </div>
    </div>
  );
}

function ItemBar({ item, teamColor, left, width, laneHeight, pxPerDay, windowStart, windowEnd, onItemUpdate, onItemClick }: {
  item: RoadmapItem;
  teamColor: string;
  left: number;
  width: number;
  laneHeight: number;
  pxPerDay: number;
  windowStart: Date;
  windowEnd: Date;
  onItemUpdate: (item: RoadmapItem) => void;
  onItemClick: (item: RoadmapItem) => void;
}) {
  const [dragging, setDragging] = useState(false);
  const [resizing, setResizing] = useState<null | "left" | "right">(null);
  const [draftLeft, setDraftLeft] = useState(left);
  const [draftWidth, setDraftWidth] = useState(width);
  const startRef = useRef<number>(0);
  const widthRef = useRef<number>(0);

  const onPointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).dataset.handle) return; // resizing handles take precedence
    setDragging(true);
    startRef.current = e.clientX;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (dragging) {
      const deltaX = e.clientX - startRef.current;
      setDraftLeft(left + deltaX);
    } else if (resizing) {
      if (resizing === "right") {
        const deltaX = e.clientX - startRef.current;
        setDraftWidth(Math.max(24, widthRef.current + deltaX));
      } else {
        // left resize
        const deltaX = e.clientX - startRef.current;
        const newLeft = left + deltaX;
        const newWidth = Math.max(24, width - deltaX);
        setDraftLeft(newLeft);
        setDraftWidth(newWidth);
      }
    }
  };
  const commitMove = (finalLeft: number, finalWidth: number) => {
    const daysFromStart = Math.round(finalLeft / pxPerDay);
    const newStart = startOfDay(new Date(windowStart));
    newStart.setDate(newStart.getDate() + daysFromStart);

    const durationDays = Math.max(1, Math.round(finalWidth / pxPerDay));
    const newEnd = startOfDay(new Date(newStart));
    newEnd.setDate(newEnd.getDate() + durationDays - 1);

    const clampedStart = max([newStart, windowStart]);
    const clampedEnd = min([newEnd, windowEnd]);

    onItemUpdate({ ...item, startDate: clampedStart.toISOString().slice(0,10), endDate: clampedEnd.toISOString().slice(0,10) });
  };
  const onPointerUp = (e: React.PointerEvent) => {
    if (dragging) {
      commitMove(draftLeft, draftWidth);
    } else if (resizing) {
      commitMove(draftLeft, draftWidth);
    } else {
      onItemClick(item);
    }
    setDragging(false);
    setResizing(null);
  };

  const onResizeDown = (side: "left" | "right") => (e: React.PointerEvent) => {
    setResizing(side);
    startRef.current = e.clientX;
    widthRef.current = width;
    (e.currentTarget.parentElement as HTMLElement)?.setPointerCapture(e.pointerId);
    e.stopPropagation();
  };

  const effectiveLeft = dragging || resizing ? draftLeft : left;
  const effectiveWidth = dragging || resizing ? draftWidth : width;
  const textColor = getReadableTextColor(teamColor);

  const progressWidth = Math.max(0, Math.min(100, item.progress));

  return (
    <motion.div
      className={cn(
        "absolute cursor-grab select-none rounded-md border border-black/5 text-xs shadow-card"
      )}
      style={{
        left: 0,
        transform: `translateX(${effectiveLeft}px)`,
        top: laneHeight / 2 - 16,
        width: effectiveWidth,
        height: 32,
        backgroundColor: teamColor,
        color: textColor,
        willChange: "transform, width",
      }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      layout
      transition={{ type: "spring", stiffness: 180, damping: 24 }}
    >
      {/* content */}
      <div className="flex h-full w-full items-center overflow-hidden">
        <div className="px-2 font-medium truncate">{item.title}</div>
      </div>
      {/* progress fill */}
      <div className="absolute inset-y-0 left-0" style={{ width: `${progressWidth}%`, background: "rgba(255,255,255,0.2)" }} />
      {/* resize handles */}
      <div data-handle onPointerDown={onResizeDown("left")} className="absolute left-0 top-0 h-full w-3 cursor-ew-resize" style={{ background: "rgba(255,255,255,0.35)" }} />
      <div data-handle onPointerDown={onResizeDown("right")} className="absolute right-0 top-0 h-full w-3 cursor-ew-resize" style={{ background: "rgba(255,255,255,0.35)" }} />
    </motion.div>
  );
}
