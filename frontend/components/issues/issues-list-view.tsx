"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { IssuesListSkeleton } from "@/components/issues/issues-list-skeleton";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ApiError } from "@/lib/api/client";
import { listAllIssues, updateIssue } from "@/lib/api/issues";
import { listProjects } from "@/lib/api/projects";
import type { Issue, IssuePriority, IssueStatus, PaginatedResponse, Project } from "@/lib/api/types";
import { useAuth } from "@/lib/auth/auth-provider";
import {
  PRIORITY_FILTER_ITEMS,
  PRIORITY_LABELS,
  STATUS_FILTER_ITEMS,
  STATUS_ITEMS,
} from "@/lib/labels";
import { cn } from "@/lib/utils";

function priorityBadgeVariant(
  priority: IssuePriority,
): "secondary" | "default" | "warning" {
  if (priority === "HIGH") return "warning";
  if (priority === "MEDIUM") return "default";
  return "secondary";
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("es-CL", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function parseInitialProjectId(value: string | undefined): string | "all" {
  if (value && value.length > 0) return value;
  return "all";
}

export function IssuesListView({
  initialFilterProjectId,
  initialQuery = "",
  initialStatus = "all",
  initialPriority = "all",
}: {
  initialFilterProjectId?: string;
  initialQuery?: string;
  initialStatus?: IssueStatus | "all";
  initialPriority?: IssuePriority | "all";
}) {
  const router = useRouter();
  const { token } = useAuth();

  const initialProject = parseInitialProjectId(initialFilterProjectId);

  const [draftQ, setDraftQ] = useState(initialQuery);
  const [draftStatus, setDraftStatus] = useState<IssueStatus | "all">(initialStatus);
  const [draftPriority, setDraftPriority] = useState<IssuePriority | "all">(initialPriority);
  const [draftProjectId, setDraftProjectId] = useState<string | "all">(initialProject);

  const [applied] = useState(() => ({
    q: initialQuery.trim(),
    status: initialStatus,
    priority: initialPriority,
    projectId: initialProject,
  }));

  const [projects, setProjects] = useState<Project[]>([]);
  const [data, setData] = useState<PaginatedResponse<Issue> | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);
  const [dataVersion, setDataVersion] = useState(0);
  const [updatingIssueId, setUpdatingIssueId] = useState<string | null>(null);
  const [statusError, setStatusError] = useState<string | null>(null);
  const skipFullLoadingRef = useRef(false);

  const projectItems = [
    { value: "all", label: "Todos los proyectos" },
    ...projects.map((p) => ({
      value: p.id,
      label: `${p.key} â ${p.name}`,
    })),
  ];

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    void listProjects(token)
      .then((list) => {
        if (!cancelled) setProjects(list);
      })
      .catch(() => {
        if (!cancelled) setProjects([]);
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  useEffect(() => {
    let cancelled = false;
    if (!token) {
      setIsLoading(false);
      setData(null);
      return;
    }

    const run = async () => {
      if (!skipFullLoadingRef.current) {
        setIsLoading(true);
      }
      skipFullLoadingRef.current = false;
      setError(null);
      try {
        const response = await listAllIssues({
          token,
          projectId: applied.projectId === "all" ? undefined : applied.projectId,
          q: applied.q || undefined,
          status: applied.status,
          priority: applied.priority,
          page: 1,
          pageSize: 50,
        });
        if (!cancelled) setData(response);
      } catch (err) {
        if (!cancelled) {
          const message =
            err instanceof ApiError
              ? err.message
              : "No se pudo cargar el listado de issues.";
          setError(message);
          setData(null);
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    void run();
    return () => {
      cancelled = true;
    };
  }, [
    token,
    applied.q,
    applied.status,
    applied.priority,
    applied.projectId,
    retryKey,
    dataVersion,
  ]);

  function applyFilters() {
    const params = new URLSearchParams();
    if (draftProjectId !== "all") params.set("projectId", draftProjectId);
    const qTrim = draftQ.trim();
    if (qTrim) params.set("q", qTrim);
    if (draftStatus !== "all") params.set("status", draftStatus);
    if (draftPriority !== "all") params.set("priority", draftPriority);
    const qs = params.toString();
    router.push(qs ? `/dashboard/issues?${qs}` : "/dashboard/issues");
  }

  async function handleStatusChange(issue: Issue, next: IssueStatus) {
    if (next === issue.status || !token) return;
    setStatusError(null);
    setUpdatingIssueId(issue.id);
    try {
      await updateIssue({ issueId: issue.id, token, body: { status: next } });
      skipFullLoadingRef.current = true;
      setDataVersion((v) => v + 1);
      toast.success("Estado actualizado");
    } catch (err) {
      const message =
        err instanceof ApiError ? err.message : "No se pudo actualizar el estado.";
      setStatusError(message);
      toast.error(message);
    } finally {
      setUpdatingIssueId(null);
    }
  }

  const appliedLabel =
    applied.projectId === "all"
      ? " de todos tus proyectos."
      : " del proyecto seleccionado.";

  if (isLoading) {
    return <IssuesListSkeleton />;
  }

  return (
    <Card>
      <CardHeader className="border-b pb-4">
        <CardTitle>Issues</CardTitle>
        <CardDescription>
          Busca, filtra y revisa el estado de los issues
          {appliedLabel}
        </CardDescription>
        <CardAction className="flex flex-wrap justify-end gap-2">
          <Link
            href="/dashboard/issues/new"
            className={cn(buttonVariants({ variant: "default", size: "sm" }))}
          >
            Nuevo issue
          </Link>
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-4 pt-4">
        <div className="flex flex-col gap-2 md:flex-row md:flex-wrap md:items-center">
          <Select
            items={projectItems}
            value={draftProjectId}
            onValueChange={(value) =>
              setDraftProjectId(value === null || value === "all" ? "all" : value)
            }
          >
            <SelectTrigger className="min-w-[10rem] md:max-w-[14rem]" aria-label="Filtrar por proyecto">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {projectItems.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
          <Input
            className="min-w-0 flex-1 md:min-w-[12rem]"
            value={draftQ}
            onChange={(event) => setDraftQ(event.target.value)}
            placeholder="Buscar por Título o Descripción"
            aria-label="Buscar issues"
          />
          <Select
            items={[...STATUS_FILTER_ITEMS]}
            value={draftStatus}
            onValueChange={(value) => {
              if (value === null) return;
              setDraftStatus(value as IssueStatus | "all");
            }}
          >
            <SelectTrigger className="w-full md:w-auto" aria-label="Filtrar por estado">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {STATUS_FILTER_ITEMS.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
          <Select
            items={[...PRIORITY_FILTER_ITEMS]}
            value={draftPriority}
            onValueChange={(value) => {
              if (value === null) return;
              setDraftPriority(value as IssuePriority | "all");
            }}
          >
            <SelectTrigger className="w-full md:w-auto" aria-label="Filtrar por prioridad">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {PRIORITY_FILTER_ITEMS.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
          <Button type="button" onClick={applyFilters} className="shrink-0">
            Aplicar
          </Button>
        </div>

        {error ? (
          <div className="flex flex-col gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive sm:flex-row sm:items-center sm:justify-between">
            <p>{error}</p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="shrink-0 border-destructive/40 text-destructive hover:bg-destructive/10"
              onClick={() => setRetryKey((k) => k + 1)}
            >
              Reintentar
            </Button>
          </div>
        ) : null}

        {statusError ? (
          <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
            {statusError}
          </div>
        ) : null}

        {!error && (!data || data.items.length === 0) ? (
          <div className="rounded-lg border border-dashed border-border bg-muted/30 p-6 text-sm text-muted-foreground">
            No hay issues para los filtros seleccionados.
          </div>
        ) : null}

        {!error && data && data.items.length > 0 ? (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Título</TableHead>
                  <TableHead>Proyecto</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead>Prioridad</TableHead>
                  <TableHead>Actualizado</TableHead>
                  <TableHead>Asignado a</TableHead>
                  <TableHead className="text-right">Acción</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.items.map((issue) => (
                  <TableRow key={issue.id}>
                    <TableCell className="font-medium">{issue.title}</TableCell>
                    <TableCell>
                      {issue.project
                        ? `${issue.project.key} - ${issue.project.name}`
                        : "-"}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Select
                          items={[...STATUS_ITEMS]}
                          value={issue.status}
                          disabled={updatingIssueId === issue.id}
                          onValueChange={(value) => {
                            if (value === null) return;
                            void handleStatusChange(issue, value as IssueStatus);
                          }}
                        >
                          <SelectTrigger
                            className="min-w-[9.5rem]"
                            aria-label={`Estado de ${issue.title}`}
                          >
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectGroup>
                              {STATUS_ITEMS.map((item) => (
                                <SelectItem key={item.value} value={item.value}>
                                  {item.label}
                                </SelectItem>
                              ))}
                            </SelectGroup>
                          </SelectContent>
                        </Select>
                        {updatingIssueId === issue.id ? (
                          <Spinner className="size-4 shrink-0 text-muted-foreground" />
                        ) : null}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={priorityBadgeVariant(issue.priority)}>
                        {PRIORITY_LABELS[issue.priority]}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {formatDate(issue.updatedAt)}
                    </TableCell>
                    <TableCell>
                      {issue.assignee?.displayName ?? issue.assignee?.email ?? "Sin asignar"}
                    </TableCell>
                    <TableCell className="text-right">
                      <Link
                        href={`/dashboard/issues/${issue.id}`}
                        className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}
                      >
                        Ver
                      </Link>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <p className="text-xs text-muted-foreground">
              Mostrando {data.items.length} de {data.total} issues.
            </p>
          </>
        ) : null}
      </CardContent>
    </Card>
  );
}
