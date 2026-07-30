import type { IssuePriority, IssueStatus } from "@/lib/api/types";

export const STATUS_LABELS: Record<IssueStatus, string> = {
  TODO: "Por hacer",
  IN_PROGRESS: "En progreso",
  DONE: "Hecho",
};

export const PRIORITY_LABELS: Record<IssuePriority, string> = {
  LOW: "Baja",
  MEDIUM: "Media",
  HIGH: "Alta",
};

export const STATUS_FILTER_ITEMS = [
  { value: "all", label: "Todos" },
  { value: "TODO", label: STATUS_LABELS.TODO },
  { value: "IN_PROGRESS", label: STATUS_LABELS.IN_PROGRESS },
  { value: "DONE", label: STATUS_LABELS.DONE },
] as const;

export const STATUS_ITEMS = [
  { value: "TODO", label: STATUS_LABELS.TODO },
  { value: "IN_PROGRESS", label: STATUS_LABELS.IN_PROGRESS },
  { value: "DONE", label: STATUS_LABELS.DONE },
] as const;

export const PRIORITY_FILTER_ITEMS = [
  { value: "all", label: "Cualquier prioridad" },
  { value: "LOW", label: PRIORITY_LABELS.LOW },
  { value: "MEDIUM", label: PRIORITY_LABELS.MEDIUM },
  { value: "HIGH", label: PRIORITY_LABELS.HIGH },
] as const;

export const PRIORITY_ITEMS = [
  { value: "LOW", label: PRIORITY_LABELS.LOW },
  { value: "MEDIUM", label: PRIORITY_LABELS.MEDIUM },
  { value: "HIGH", label: PRIORITY_LABELS.HIGH },
] as const;
