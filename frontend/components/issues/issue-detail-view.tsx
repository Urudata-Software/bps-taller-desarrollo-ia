"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

import { ConfirmDeleteDialog } from "@/components/confirm-delete-dialog";
import { DiscardChangesDialog } from "@/components/discard-changes-dialog";
import { IssueActivity } from "@/components/issues/issue-activity";
import { IssueComments } from "@/components/issues/issue-comments";
import { IssueLabelsCard } from "@/components/issues/issue-labels-card";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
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
import { Textarea } from "@/components/ui/textarea";
import { ApiError } from "@/lib/api/client";
import { deleteIssue, getIssue, updateIssue } from "@/lib/api/issues";
import { getProject } from "@/lib/api/projects";
import type { Issue, ProjectDetail } from "@/lib/api/types";
import { useAuth } from "@/lib/auth/auth-provider";
import { PRIORITY_ITEMS, STATUS_ITEMS } from "@/lib/labels";
import { type EditIssueFormValues, editIssueFormSchema } from "@/lib/validations/issue";
import { cn } from "@/lib/utils";

function formatDateTime(value: string) {
  return new Date(value).toLocaleString("es-CL", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function issueToFormValues(issue: Issue): EditIssueFormValues {
  return {
    title: issue.title,
    description: issue.description ?? "",
    status: issue.status,
    priority: issue.priority,
    assigneeId: issue.assigneeId ?? "",
  };
}

export function IssueDetailView({ issueId }: { issueId: string }) {
  const router = useRouter();
  const { token } = useAuth();
  const [issue, setIssue] = useState<Issue | null>(null);
  const [project, setProject] = useState<ProjectDetail | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [projectError, setProjectError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [loadVersion, setLoadVersion] = useState(0);

  const form = useForm<EditIssueFormValues>({
    resolver: zodResolver(editIssueFormSchema),
    defaultValues: {
      title: "",
      description: "",
      status: "TODO",
      priority: "MEDIUM",
      assigneeId: "",
    },
  });

  const applyIssueToForm = useCallback(
    (next: Issue) => {
      form.reset(issueToFormValues(next));
    },
    [form],
  );

  const reloadIssue = useCallback(async () => {
    if (!token) return;
    const refreshed = await getIssue({ issueId, token });
    setIssue(refreshed);
  }, [token, issueId]);

  async function handleDeleteIssue() {
    if (!token) return;
    try {
      await deleteIssue({ issueId, token });
      toast.success("Issue eliminado");
      router.push("/dashboard/issues");
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "No se pudo eliminar el issue.",
      );
      throw err;
    }
  }

  useEffect(() => {
    if (!token) {
      setIsLoading(false);
      setIssue(null);
      setProject(null);
      setLoadError(null);
      setProjectError(null);
      setNotFound(false);
      return;
    }

    let cancelled = false;
    setIsLoading(true);
    setLoadError(null);
    setProjectError(null);
    setNotFound(false);

    void (async () => {
      try {
        const loaded = await getIssue({ issueId, token });
        if (cancelled) return;
        setIssue(loaded);
        applyIssueToForm(loaded);
        try {
          const proj = await getProject(token, loaded.projectId);
          if (!cancelled) {
            setProject(proj);
            setProjectError(null);
          }
        } catch (err) {
          if (!cancelled) {
            setProject(null);
            setProjectError(
              err instanceof ApiError
                ? err.message
                : "No se pudo cargar el proyecto.",
            );
          }
        }
      } catch (err) {
        if (cancelled) return;
        setIssue(null);
        setProject(null);
        if (err instanceof ApiError && err.status === 404) {
          setNotFound(true);
        } else {
          setLoadError(
            err instanceof ApiError
              ? err.message
              : "No se pudo cargar el issue.",
          );
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [token, issueId, loadVersion, applyIssueToForm]);

  const onSubmit = form.handleSubmit(async (data) => {
    if (!token) return;
    try {
      const descriptionTrim = data.description.trim();
      await updateIssue({
        issueId,
        token,
        body: {
          title: data.title.trim(),
          ...(descriptionTrim.length > 0 ? { description: descriptionTrim } : { description: "" }),
          status: data.status,
          priority: data.priority,
          assigneeId: data.assigneeId === "" ? null : data.assigneeId,
        },
      });
      const refreshed = await getIssue({ issueId, token });
      setIssue(refreshed);
      applyIssueToForm(refreshed);
      form.clearErrors();
      toast.success("Issue guardado");
      router.refresh();
    } catch (err) {
      const message =
        err instanceof ApiError ? err.message : "No se pudo guardar el issue.";
      form.setError("root", { message });
      toast.error(message);
    }
  });

  const assigneeItems = useMemo(
    () => [
      { value: "__none__", label: "Sin asignar" },
      ...(project?.members ?? []).map((m) => ({
        value: m.userId,
        label: m.user.displayName ?? m.user.email,
      })),
    ],
    [project?.members],
  );

  if (!token) {
    return (
      <Card className="w-full">
        <CardHeader>
          <CardTitle>Issue</CardTitle>
          <CardDescription>
            Inicia sesiÃ³n para ver y editar este issue.
          </CardDescription>
        </CardHeader>
        <CardFooter>
          <Link href="/dashboard/issues" className={cn(buttonVariants({ variant: "outline" }))}>
            Volver al listado
          </Link>
        </CardFooter>
      </Card>
    );
  }

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Spinner className="size-5" />
        Cargando issueâ¦
      </div>
    );
  }

  if (notFound) {
    return (
      <Card className="w-full">
        <CardHeader>
          <CardTitle>Issue no encontrado</CardTitle>
          <CardDescription>
            No existe o no tenes acceso a este issue.
          </CardDescription>
        </CardHeader>
        <CardFooter>
          <Link href="/dashboard/issues" className={cn(buttonVariants({ variant: "outline" }))}>
            Volver al listado
          </Link>
        </CardFooter>
      </Card>
    );
  }

  if (loadError || !issue) {
    return (
      <Card className="w-full">
        <CardHeader>
          <CardTitle>No se pudo cargar</CardTitle>
          <CardDescription>{loadError ?? "Error desconocido."}</CardDescription>
        </CardHeader>
        <CardFooter className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" onClick={() => setLoadVersion((v) => v + 1)}>
            Reintentar
          </Button>
          <Link href="/dashboard/issues" className={cn(buttonVariants({ variant: "ghost" }))}>
            Volver al listado
          </Link>
        </CardFooter>
      </Card>
    );
  }

  return (
    <div className="flex w-full flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex flex-col gap-1">
        <h1 className="font-heading text-2xl font-semibold tracking-tight">Editar issue</h1>
        <p className="text-sm text-muted-foreground">
          Actualizado {formatDateTime(issue.updatedAt)}
          {project ? (
            <>
              {" Â· "}
              Proyecto:{" "}
              <span className="text-foreground">
                {project.key} â {project.name}
              </span>
            </>
          ) : null}
        </p>
        </div>
        <ConfirmDeleteDialog
          triggerLabel="Eliminar issue"
          title="¿Eliminar issue?"
          description="Se eliminarán también sus comentarios. Esta acción no se puede deshacer."
          onConfirm={handleDeleteIssue}
        />
      </div>

      {projectError ? (
        <div className="rounded-lg border border-warning/40 bg-warning/10 px-3 py-2 text-sm text-warning-foreground">
          {projectError} (la asignacion puede estar limitada hasta que cargue el proyecto).
        </div>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Detalle</CardTitle>
          <CardDescription>
            Creado {formatDateTime(issue.createdAt)} Â· ID {issue.id}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="contents">
            <FieldGroup>
              <Field data-invalid={!!form.formState.errors.title}>
                <FieldLabel htmlFor="edit-issue-title">Título</FieldLabel>
                <Input
                  id="edit-issue-title"
                  type="text"
                  autoComplete="off"
                  aria-invalid={!!form.formState.errors.title}
                  disabled={form.formState.isSubmitting}
                  {...form.register("title")}
                />
                <FieldError errors={[form.formState.errors.title]} />
              </Field>

              <Field data-invalid={!!form.formState.errors.description}>
                <FieldLabel htmlFor="edit-issue-description">Descripción</FieldLabel>
                <Textarea
                  id="edit-issue-description"
                  rows={4}
                  aria-invalid={!!form.formState.errors.description}
                  disabled={form.formState.isSubmitting}
                  {...form.register("description")}
                />
                <FieldError errors={[form.formState.errors.description]} />
              </Field>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field data-invalid={!!form.formState.errors.status}>
                  <FieldLabel htmlFor="edit-issue-status">Estado</FieldLabel>
                  <Controller
                    control={form.control}
                    name="status"
                    render={({ field }) => (
                      <Select
                        items={STATUS_ITEMS}
                        value={field.value}
                        onValueChange={(value) => {
                          if (value) field.onChange(value);
                        }}
                        disabled={form.formState.isSubmitting}
                      >
                        <SelectTrigger
                          id="edit-issue-status"
                          className="w-full"
                          aria-invalid={!!form.formState.errors.status}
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
                    )}
                  />
                  <FieldError errors={[form.formState.errors.status]} />
                </Field>
                <Field data-invalid={!!form.formState.errors.priority}>
                  <FieldLabel htmlFor="edit-issue-priority">Prioridad</FieldLabel>
                  <Controller
                    control={form.control}
                    name="priority"
                    render={({ field }) => (
                      <Select
                        items={PRIORITY_ITEMS}
                        value={field.value}
                        onValueChange={(value) => {
                          if (value) field.onChange(value);
                        }}
                        disabled={form.formState.isSubmitting}
                      >
                        <SelectTrigger
                          id="edit-issue-priority"
                          className="w-full"
                          aria-invalid={!!form.formState.errors.priority}
                        >
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectGroup>
                            {PRIORITY_ITEMS.map((item) => (
                              <SelectItem key={item.value} value={item.value}>
                                {item.label}
                              </SelectItem>
                            ))}
                          </SelectGroup>
                        </SelectContent>
                      </Select>
                    )}
                  />
                  <FieldError errors={[form.formState.errors.priority]} />
                </Field>
              </div>

              <Field data-invalid={!!form.formState.errors.assigneeId}>
                <FieldLabel htmlFor="edit-issue-assignee">Asignado a</FieldLabel>
                <Controller
                  control={form.control}
                  name="assigneeId"
                  render={({ field }) => (
                    <Select
                      items={assigneeItems}
                      value={field.value ? field.value : "__none__"}
                      onValueChange={(value) =>
                        field.onChange(value === "__none__" || value === null ? "" : value)
                      }
                      disabled={form.formState.isSubmitting}
                    >
                      <SelectTrigger
                        id="edit-issue-assignee"
                        className="w-full"
                        aria-invalid={!!form.formState.errors.assigneeId}
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          {assigneeItems.map((item) => (
                            <SelectItem key={item.value} value={item.value}>
                              {item.label}
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  )}
                />
                <FieldError errors={[form.formState.errors.assigneeId]} />
              </Field>

              {form.formState.errors.root ? (
                <FieldError>{form.formState.errors.root.message}</FieldError>
              ) : null}

              <div className="flex flex-wrap gap-2">
                <Button type="submit" disabled={form.formState.isSubmitting}>
                  {form.formState.isSubmitting ? (
                    <>
                      <Spinner data-icon="inline-start" className="size-4" />
                      Guardandoâ¦
                    </>
                  ) : (
                    "Guardar cambios"
                  )}
                </Button>
                <DiscardChangesDialog
                  href="/dashboard/issues"
                  dirty={form.formState.isDirty}
                />
              </div>
            </FieldGroup>
          </form>
        </CardContent>
      </Card>

      <IssueLabelsCard
        issueId={issueId}
        projectLabels={project?.labels ?? []}
        assignedLabelIds={(issue.issueLabels ?? []).map((il) => il.labelId)}
        onChanged={reloadIssue}
      />

      <IssueComments issueId={issueId} />

      <IssueActivity issueId={issueId} refreshKey={issue.updatedAt} />
    </div>
  );
}
