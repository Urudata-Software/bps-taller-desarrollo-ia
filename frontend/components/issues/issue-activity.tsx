"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";
import { ApiError } from "@/lib/api/client";
import { listIssueActivity } from "@/lib/api/issues";
import type { ActivityLog, IssuePriority, IssueStatus } from "@/lib/api/types";
import { useAuth } from "@/lib/auth/auth-provider";
import { PRIORITY_LABELS, STATUS_LABELS } from "@/lib/labels";

const PAGE_SIZE = 10;

function formatDateTime(value: string) {
  return new Date(value).toLocaleString("es-CL", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function describeEntry(entry: ActivityLog): string {
  if (entry.type === "CREATED") return "creó el issue";

  switch (entry.field) {
    case "status": {
      const from = entry.oldValue ? STATUS_LABELS[entry.oldValue as IssueStatus] : "—";
      const to = entry.newValue ? STATUS_LABELS[entry.newValue as IssueStatus] : "—";
      return `cambió el estado de ${from} a ${to}`;
    }
    case "priority": {
      const from = entry.oldValue ? PRIORITY_LABELS[entry.oldValue as IssuePriority] : "—";
      const to = entry.newValue ? PRIORITY_LABELS[entry.newValue as IssuePriority] : "—";
      return `cambió la prioridad de ${from} a ${to}`;
    }
    case "title":
      return `cambió el título a "${entry.newValue ?? ""}"`;
    case "description":
      return "actualizó la descripción";
    case "assigneeId":
      return entry.newValue ? "cambió el asignado" : "quitó el asignado";
    case "labels":
      return "actualizó las etiquetas";
    default:
      return "actualizó el issue";
  }
}

export function IssueActivity({
  issueId,
  refreshKey,
}: {
  issueId: string;
  /** Cambia cuando el issue se edita, para recargar el timeline. */
  refreshKey: string;
}) {
  const { token } = useAuth();
  const [entries, setEntries] = useState<ActivityLog[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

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
        const result = await listIssueActivity({
          issueId,
          token,
          page: 1,
          pageSize: PAGE_SIZE,
        });
        if (!cancelled) {
          setEntries(result.items);
          setTotal(result.total);
          setPage(1);
        }
      } catch (err) {
        if (!cancelled) {
          setLoadError(
            err instanceof ApiError ? err.message : "No se pudo cargar la actividad.",
          );
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token, issueId, refreshKey]);

  async function handleLoadMore() {
    if (!token) return;
    setIsLoadingMore(true);
    try {
      const next = await listIssueActivity({
        issueId,
        token,
        page: page + 1,
        pageSize: PAGE_SIZE,
      });
      setEntries((prev) => [...prev, ...next.items]);
      setTotal(next.total);
      setPage(next.page);
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "No se pudo cargar más actividad.",
      );
    } finally {
      setIsLoadingMore(false);
    }
  }

  if (!token) return null;

  return (
    <Card data-testid="issue-activity">
      <CardHeader>
        <CardTitle>Actividad</CardTitle>
        <CardDescription>Historial de cambios del issue.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {isLoading ? (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Spinner className="size-4" />
            Cargando actividad…
          </div>
        ) : loadError ? (
          <p className="text-sm text-destructive">{loadError}</p>
        ) : entries.length === 0 ? (
          <p className="text-sm text-muted-foreground">Sin actividad registrada.</p>
        ) : (
          <ol className="flex flex-col gap-2 border-l border-border pl-4">
            {entries.map((entry) => (
              <li key={entry.id} className="text-sm" data-testid="activity-item">
                <span className="font-medium">
                  {entry.user?.displayName ?? entry.user?.email ?? "Alguien"}
                </span>{" "}
                {describeEntry(entry)}
                <span className="ml-2 text-xs text-muted-foreground">
                  {formatDateTime(entry.createdAt)}
                </span>
              </li>
            ))}
          </ol>
        )}

        {!isLoading && !loadError && entries.length < total ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="self-start"
            disabled={isLoadingMore}
            onClick={() => void handleLoadMore()}
          >
            {isLoadingMore ? (
              <>
                <Spinner data-icon="inline-start" className="size-4" />
                Cargando…
              </>
            ) : (
              `Cargar más (${entries.length} de ${total})`
            )}
          </Button>
        ) : null}
      </CardContent>
    </Card>
  );
}
