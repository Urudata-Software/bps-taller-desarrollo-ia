"use client";

import {
  DndContext,
  type DragEndEvent,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import Link from "next/link";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";
import { ApiError } from "@/lib/api/client";
import { listIssues, updateIssue } from "@/lib/api/issues";
import { getProject } from "@/lib/api/projects";
import type {
  Issue,
  IssuePriority,
  IssueStatus,
  ProjectDetail,
} from "@/lib/api/types";
import { useAuth } from "@/lib/auth/auth-provider";
import { PRIORITY_LABELS, STATUS_LABELS } from "@/lib/labels";
import { cn } from "@/lib/utils";

const COLUMNS: IssueStatus[] = ["TODO", "IN_PROGRESS", "DONE"];

function priorityBadgeVariant(
  priority: IssuePriority,
): "secondary" | "default" | "warning" {
  if (priority === "HIGH") return "warning";
  if (priority === "MEDIUM") return "default";
  return "secondary";
}

function BoardCard({ issue }: { issue: Issue }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } =
    useDraggable({ id: issue.id });

  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      data-testid="board-card"
      className={cn(
        "flex cursor-grab flex-col gap-2 rounded-lg border border-border bg-card p-3 text-sm shadow-xs",
        isDragging && "z-10 opacity-80 shadow-md",
      )}
      style={
        transform
          ? { transform: `translate(${transform.x}px, ${transform.y}px)` }
          : undefined
      }
    >
      <p className="font-medium">{issue.title}</p>
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant={priorityBadgeVariant(issue.priority)}>
          {PRIORITY_LABELS[issue.priority]}
        </Badge>
        <span className="text-xs text-muted-foreground">
          {issue.assignee?.displayName ?? issue.assignee?.email ?? "Sin asignar"}
        </span>
        <Link
          href={`/dashboard/issues/${issue.id}`}
          className="ml-auto text-xs underline underline-offset-2 hover:text-foreground"
          onPointerDown={(event) => event.stopPropagation()}
        >
          Ver
        </Link>
      </div>
    </div>
  );
}

function BoardColumn({
  status,
  issues,
  pendingIssueId,
}: {
  status: IssueStatus;
  issues: Issue[];
  pendingIssueId: string | null;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: status });

  return (
    <div
      ref={setNodeRef}
      data-testid={`board-column-${status}`}
      className={cn(
        "flex min-h-[16rem] flex-1 flex-col gap-2 rounded-xl border border-border bg-muted/30 p-3",
        isOver && "border-primary/50 bg-primary/5",
      )}
    >
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold">{STATUS_LABELS[status]}</h2>
        <Badge variant="secondary">{issues.length}</Badge>
      </div>
      <div className="flex flex-col gap-2">
        {issues.map((issue) =>
          pendingIssueId === issue.id ? (
            <div
              key={issue.id}
              className="flex items-center gap-2 rounded-lg border border-border bg-card p-3 text-sm text-muted-foreground"
            >
              <Spinner className="size-4" />
              Moviendo…
            </div>
          ) : (
            <BoardCard key={issue.id} issue={issue} />
          ),
        )}
        {issues.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border p-3 text-xs text-muted-foreground">
            Sin issues.
          </p>
        ) : null}
      </div>
    </div>
  );
}

export function ProjectBoardView({ projectId }: { projectId: string }) {
  const { token } = useAuth();
  const [project, setProject] = useState<ProjectDetail | null>(null);
  const [issues, setIssues] = useState<Issue[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);
  const [pendingIssueId, setPendingIssueId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
  );

  useEffect(() => {
    if (!token) {
      setIsLoading(false);
      return;
    }
    let cancelled = false;
    setIsLoading(true);
    setLoadError(null);
    void (async () => {
      try {
        const [proj, list] = await Promise.all([
          getProject(token, projectId),
          listIssues({ projectId, token, page: 1, pageSize: 50 }),
        ]);
        if (!cancelled) {
          setProject(proj);
          setIssues(list.items);
        }
      } catch (err) {
        if (!cancelled) {
          setLoadError(
            err instanceof ApiError ? err.message : "No se pudo cargar el tablero.",
          );
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token, projectId, retryKey]);

  async function handleDragEnd(event: DragEndEvent) {
    const issueId = String(event.active.id);
    const overId = event.over?.id;
    if (!token || !overId) return;
    const nextStatus = String(overId) as IssueStatus;
    if (!COLUMNS.includes(nextStatus)) return;

    const issue = issues.find((i) => i.id === issueId);
    if (!issue || issue.status === nextStatus) return;

    const previousStatus = issue.status;
    setIssues((prev) =>
      prev.map((i) => (i.id === issueId ? { ...i, status: nextStatus } : i)),
    );
    setPendingIssueId(issueId);
    try {
      await updateIssue({ issueId, token, body: { status: nextStatus } });
      toast.success(`Movido a ${STATUS_LABELS[nextStatus]}`);
    } catch (err) {
      setIssues((prev) =>
        prev.map((i) => (i.id === issueId ? { ...i, status: previousStatus } : i)),
      );
      toast.error(
        err instanceof ApiError ? err.message : "No se pudo mover el issue.",
      );
    } finally {
      setPendingIssueId(null);
    }
  }

  if (!token) return null;

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Spinner className="size-5" />
        Cargando tablero…
      </div>
    );
  }

  if (loadError || !project) {
    return (
      <Card className="w-full">
        <CardHeader>
          <CardTitle>No se pudo cargar el tablero</CardTitle>
          <CardDescription>{loadError ?? "Error desconocido."}</CardDescription>
        </CardHeader>
        <div className="flex gap-2 px-6 pb-6">
          <Button type="button" variant="outline" onClick={() => setRetryKey((k) => k + 1)}>
            Reintentar
          </Button>
          <Link
            href="/dashboard/projects"
            className={cn(buttonVariants({ variant: "ghost" }))}
          >
            Volver a proyectos
          </Link>
        </div>
      </Card>
    );
  }

  return (
    <div className="flex w-full flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex flex-col gap-1">
          <h1 className="font-heading text-2xl font-semibold tracking-tight">
            Tablero — {project.key}
          </h1>
          <p className="text-sm text-muted-foreground">
            Arrastrá los issues entre columnas para cambiar su estado.
          </p>
        </div>
        <Link
          href={`/dashboard/projects/${projectId}`}
          className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
        >
          Ver proyecto
        </Link>
      </div>

      <DndContext sensors={sensors} onDragEnd={(event) => void handleDragEnd(event)}>
        <div className="flex flex-col gap-4 md:flex-row">
          {COLUMNS.map((status) => (
            <BoardColumn
              key={status}
              status={status}
              issues={issues.filter((issue) => issue.status === status)}
              pendingIssueId={pendingIssueId}
            />
          ))}
        </div>
      </DndContext>
    </div>
  );
}
