export type Status = "planned" | "in-progress" | "completed" | "at-risk" | "blocked";
export type Priority = "low" | "medium" | "high" | "critical";

export interface Team {
  id: string;
  name: string;
  color: string; // hex
}

export interface RoadmapItem {
  id: string;
  title: string;
  description?: string;
  startDate: string; // ISO date
  endDate: string;   // ISO date
  team: string;      // team name for simplicity
  status: Status;
  priority: Priority;
  progress: number; // 0-100
  tags?: string[];
}
