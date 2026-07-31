"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { ConfirmDeleteDialog } from "@/components/confirm-delete-dialog";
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
import {
  bulkUpdateIssues,
  deleteIssue,
  listAllIssues,
  updateIssue,
} from "@/lib/api/issues";
import { getProject, listProjects } from "@/lib/api/projects";
import type {
  Issue,
  IssuePriority,
  IssueStatus,
  PaginatedResponse,
  Project,
  ProjectLabel,
} from "@/lib/api/types";
import { useAuth } from "@/lib/auth/auth-provider";
import {
  PRIORITY_FILTER_ITEMS,
  PRIORITY_ITEMS,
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
  initialLabelId,
}: {
  initialFilterProjectId?: string;
  initialQuery?: string;
  initialStatus?: IssueStatus | "all";
  initialPriority?: IssuePriority | "all";
  initialLabelId?: string;
}) {
  const router = useRouter();
  const { token } = useAuth();

  const initialProject = parseInitialProjectId(initialFilterProjectId);

  const [draftQ, setDraftQ] = useState(initialQuery);
  const [draftStatus, setDraftStatus] = useState<IssueStatus | "all">(initialStatus);
  const [draftPriority, setDraftPriority] = useState<IssuePriority | "all">(initialPriority);
  const [draftProjectId, setDraftProjectId] = useState<string | "all">(initialProject);
  const [draftLabelId, setDraftLabelId] = useState<string | "all">(initialLabelId ?? "all");
  const [projectLabels, setProjectLabels] = useState<ProjectLabel[]>([]);

  const [applied] = useState(() => ({
    q: initialQuery.trim(),
    status: initialStatus,
    priority: initialPriority,
    projectId: initialProject,
    labelId: initialLabelId ?? "all",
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

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkStatus, setBulkStatus] = useState<IssueStatus | "none">("none");
  const [bulkPriority, setBulkPriority] = useState<IssuePriority | "none">("none");
  const [isBulkApplying, setIsBulkApplying] = useState(false);

  const projectItems = [
    { value: "all", label: "Todos los proyectos" },
    ...projects.map((p) => ({
      value: p.id,
      label: `${p.key} â ${p.name}`,
    })),
  ];

  const labelItems = [
    { value: "all", label: "Todas las etiquetas" },
    ...projectLabels.map((label) => ({
      value: label.id,
      label: label.name,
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
    if (!token || draftProjectId === "all") {
      setProjectLabels([]);
      return;
    }
    let cancelled = false;
    void getProject(token, draftProjectId)
      .then((detail) => {
        if (!cancelled) setProjectLabels(detail.labels);
      })
      .catch(() => {
        if (!cancelled) setProjectLabels([]);
      });
    return () => {
      cancelled = true;
    };
  }, [token, draftProjectId]);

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
          labelId: applied.labelId === "all" ? undefined : applied.labelId,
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
    applied.labelId,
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
    if (draftProjectId !== "all" && draftLabelId !== "all") {
      params.set("labelId", draftLabelId);
    }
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

  function toggleSelected(issueId: string) {
    setSelectedIds((prev) =>
      prev.includes(issueId)
        ? prev.filter((id) => id !== issueId)
        : [...prev, issueId],
    );
  }

  function toggleSelectAll() {
    if (!data) return;
    const visibleIds = data.items.map((issue) => issue.id);
    setSelectedIds((prev) =>
      prev.length === visibleIds.length ? [] : visibleIds,
    );
  }

  function clearSelectionAndRefresh() {
    setSelectedIds([]);
    setBulkStatus("none");
    setBulkPriority("none");
    skipFullLoadingRef.current = true;
    setDataVersion((v) => v + 1);
  }

  async function handleBulkApply() {
    if (!token || selectedIds.length === 0) return;
    if (bulkStatus === "none" && bulkPriority === "none") {
      toast.error("Elegí un estado o una prioridad para aplicar.");
      return;
    }
    setIsBulkApplying(true);
    try {
      const result = await bulkUpdateIssues({
        token,
        body: {
          ids: selectedIds,
          ...(bulkStatus !== "none" ? { status: bulkStatus } : {}),
          ...(bulkPriority !== "none" ? { priority: bulkPriority } : {}),
        },
      });
      clearSelectionAndRefresh();
      toast.success(`${result.updated} issue${result.updated === 1 ? "" : "s"} actualizado${result.updated === 1 ? "" : "s"}`);
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "No se pudieron actualizar los issues.",
      );
    } finally {
      setIsBulkApplying(false);
    }
  }

  async function handleBulkDelete() {
    if (!token || selectedIds.length === 0) return;
    try {
      await Promise.all(
        selectedIds.map((issueId) => deleteIssue({ issueId, token })),
      );
      const count = selectedIds.length;
      clearSelectionAndRefresh();
      toast.success(`${count} issue${count === 1 ? "" : "s"} eliminado${count === 1 ? "" : "s"}`);
    } catch (err) {
      skipFullLoadingRef.current = true;
      setDataVersion((v) => v + 1);
      toast.error(
        err instanceof ApiError ? err.message : "No se pudieron eliminar los issues.",
      );
      throw err;
    }
  }

  const bulkStatusItems = [
    { value: "none", label: "Estado (sin cambio)" },
    ...STATUS_ITEMS,
  ];
  const bulkPriorityItems = [
    { value: "none", label: "Prioridad (sin cambio)" },
    ...PRIORITY_ITEMS,
  ];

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
            onValueChange={(value) => {
              const next = value === null || value === "all" ? "all" : value;
              setDraftProjectId(next);
              setDraftLabelId("all");
            }}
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
          <Select
            items={labelItems}
            value={draftLabelId}
            disabled={draftProjectId === "all"}
            onValueChange={(value) => {
              if (value === null) return;
              setDraftLabelId(value);
            }}
          >
            <SelectTrigger
              className="w-full md:w-auto"
              aria-label="Filtrar por etiqueta"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {labelItems.map((item) => (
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

        {selectedIds.length > 0 ? (
          <div
            data-testid="bulk-actions"
            className="flex flex-col gap-2 rounded-lg border border-primary/30 bg-primary/5 p-3 md:flex-row md:items-center"
          >
            <p className="text-sm font-medium">
              {selectedIds.length} seleccionado{selectedIds.length === 1 ? "" : "s"}
            </p>
            <div className="flex flex-1 flex-col gap-2 md:flex-row md:items-center md:justify-end">
              <Select
                items={bulkStatusItems}
                value={bulkStatus}
                disabled={isBulkApplying}
                onValueChange={(value) => {
                  if (value === null) return;
                  setBulkStatus(value as IssueStatus | "none");
                }}
              >
                <SelectTrigger className="md:w-auto" aria-label="Nuevo estado en lote">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {bulkStatusItems.map((item) => (
                      <SelectItem key={item.value} value={item.value}>
                        {item.label}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
              <Select
                items={bulkPriorityItems}
                value={bulkPriority}
                disabled={isBulkApplying}
                onValueChange={(value) => {
                  if (value === null) return;
                  setBulkPriority(value as IssuePriority | "none");
                }}
              >
                <SelectTrigger className="md:w-auto" aria-label="Nueva prioridad en lote">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {bulkPriorityItems.map((item) => (
                      <SelectItem key={item.value} value={item.value}>
                        {item.label}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
              <Button
                type="button"
                size="sm"
                disabled={isBulkApplying}
                onClick={() => void handleBulkApply()}
              >
                {isBulkApplying ? (
                  <>
                    <Spinner data-icon="inline-start" className="size-4" />
                    Aplicando…
                  </>
                ) : (
                  "Aplicar cambios"
                )}
              </Button>
              <ConfirmDeleteDialog
                triggerLabel="Eliminar seleccionados"
                triggerVariant="destructive"
                triggerSize="sm"
                title={`¿Eliminar ${selectedIds.length} issue${selectedIds.length === 1 ? "" : "s"}?`}
                description="Se eliminarán también sus comentarios. Esta acción no se puede deshacer."
                disabled={isBulkApplying}
                onConfirm={handleBulkDelete}
              />
            </div>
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
                  <TableHead className="w-8">
                    <input
                      type="checkbox"
                      className="size-4 accent-primary"
                      aria-label="Seleccionar todos los issues"
                      checked={
                        data.items.length > 0 &&
                        selectedIds.length === data.items.length
                      }
                      onChange={toggleSelectAll}
                    />
                  </TableHead>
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
                    <TableCell>
                      <input
                        type="checkbox"
                        className="size-4 accent-primary"
                        aria-label={`Seleccionar ${issue.title}`}
                        checked={selectedIds.includes(issue.id)}
                        onChange={() => toggleSelected(issue.id)}
                      />
                    </TableCell>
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
