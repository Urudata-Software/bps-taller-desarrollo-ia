"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

import { DiscardChangesDialog } from "@/components/discard-changes-dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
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
import { createIssue } from "@/lib/api/issues";
import { listProjects } from "@/lib/api/projects";
import type { CreateIssueInput, IssuePriority, IssueStatus, Project } from "@/lib/api/types";
import { useAuth } from "@/lib/auth/auth-provider";
import { PRIORITY_ITEMS, STATUS_ITEMS, STATUS_LABELS, PRIORITY_LABELS } from "@/lib/labels";
import {
  type CreateIssueFormValues,
  createIssueFormSchema,
} from "@/lib/validations/issue";
import { cn } from "@/lib/utils";

export function CreateIssueForm() {
  const router = useRouter();
  const { token } = useAuth();
  const [projects, setProjects] = useState<Project[]>([]);
  const [projectsError, setProjectsError] = useState<string | null>(null);
  const [projectsLoading, setProjectsLoading] = useState(true);

  const form = useForm<CreateIssueFormValues>({
    resolver: zodResolver(createIssueFormSchema),
    defaultValues: {
      projectId: "",
      title: "",
      description: "",
      status: "",
      priority: "",
    },
  });

  const projectItems = projects.map((p) => ({
    value: p.id,
    label: `${p.key} â ${p.name}`,
  }));

  useEffect(() => {
    if (!token) {
      setProjectsLoading(false);
      return;
    }
    let cancelled = false;
    void (async () => {
      setProjectsLoading(true);
      setProjectsError(null);
      try {
        const list = await listProjects(token);
        if (!cancelled) setProjects(list);
      } catch (err) {
        if (!cancelled) {
          setProjectsError(
            err instanceof ApiError
              ? err.message
              : "No se pudieron cargar los proyectos.",
          );
        }
      } finally {
        if (!cancelled) setProjectsLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token]);

  const onSubmit = form.handleSubmit(async (data) => {
    if (!token) return;
    try {
      const body: CreateIssueInput = { title: data.title.trim() };
      const desc = data.description.trim();
      if (desc) body.description = desc;
      if (data.status) body.status = data.status as IssueStatus;
      if (data.priority) body.priority = data.priority as IssuePriority;

      await createIssue({
        projectId: data.projectId,
        token,
        body,
      });
      form.clearErrors();
      toast.success("Issue creado");
      router.push("/dashboard/issues");
      router.refresh();
    } catch (err) {
      const message =
        err instanceof ApiError ? err.message : "No se pudo crear el issue.";
      form.setError("root", { message });
      toast.error(message);
    }
  });

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>Nuevo issue</CardTitle>
        <CardDescription>
          Completa los datos. El estado y la prioridad son opcionales; si los dejas
          vacios, el servidor usara valores por defecto.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {projectsLoading ? (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Spinner className="size-5" />
            Cargando proyectosâ¦
          </div>
        ) : null}
        {projectsError ? (
          <FieldError className="mb-4">{projectsError}</FieldError>
        ) : null}

        {!projectsLoading && !projectsError && projects.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No hay proyectos. Crea un proyecto en el backend o asigna acceso antes de
            abrir issues.{" "}
            <Link
              href="/dashboard/projects/new"
              className="font-medium text-foreground underline-offset-4 hover:underline"
            >
              Nuevo proyecto
            </Link>
          </p>
        ) : null}

        {projects.length > 0 ? (
          <form onSubmit={onSubmit} className="contents">
            <FieldGroup>
              <Field data-invalid={!!form.formState.errors.projectId}>
                <FieldLabel htmlFor="issue-project">Proyecto</FieldLabel>
                <Controller
                  control={form.control}
                  name="projectId"
                  render={({ field }) => (
                    <Select
                      items={projectItems}
                      value={field.value || null}
                      onValueChange={(value) => field.onChange(value ?? "")}
                      disabled={form.formState.isSubmitting}
                    >
                      <SelectTrigger
                        id="issue-project"
                        className="w-full"
                        aria-invalid={!!form.formState.errors.projectId}
                      >
                        <SelectValue placeholder="Selecciona un proyecto" />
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
                  )}
                />
                <FieldError errors={[form.formState.errors.projectId]} />
              </Field>

              <Field data-invalid={!!form.formState.errors.title}>
                <FieldLabel htmlFor="issue-title">Título</FieldLabel>
                <Input
                  id="issue-title"
                  type="text"
                  autoComplete="off"
                  aria-invalid={!!form.formState.errors.title}
                  disabled={form.formState.isSubmitting}
                  {...form.register("title")}
                />
                <FieldError errors={[form.formState.errors.title]} />
              </Field>

              <Field data-invalid={!!form.formState.errors.description}>
                <FieldLabel htmlFor="issue-description">Descripción (opcional)</FieldLabel>
                <Textarea
                  id="issue-description"
                  rows={4}
                  aria-invalid={!!form.formState.errors.description}
                  disabled={form.formState.isSubmitting}
                  {...form.register("description")}
                />
                <FieldError errors={[form.formState.errors.description]} />
              </Field>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field data-invalid={!!form.formState.errors.status}>
                  <FieldLabel htmlFor="issue-status">Estado (opcional)</FieldLabel>
                  <Controller
                    control={form.control}
                    name="status"
                    render={({ field }) => (
                      <Select
                        items={STATUS_ITEMS}
                        value={field.value || null}
                        onValueChange={(value) => field.onChange(value ?? "")}
                        disabled={form.formState.isSubmitting}
                      >
                        <SelectTrigger
                          id="issue-status"
                          className="w-full"
                          aria-invalid={!!form.formState.errors.status}
                        >
                          <SelectValue placeholder={`Predeterminado (${STATUS_LABELS.TODO})`} />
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
                  <FieldLabel htmlFor="issue-priority">Prioridad (opcional)</FieldLabel>
                  <Controller
                    control={form.control}
                    name="priority"
                    render={({ field }) => (
                      <Select
                        items={PRIORITY_ITEMS}
                        value={field.value || null}
                        onValueChange={(value) => field.onChange(value ?? "")}
                        disabled={form.formState.isSubmitting}
                      >
                        <SelectTrigger
                          id="issue-priority"
                          className="w-full"
                          aria-invalid={!!form.formState.errors.priority}
                        >
                          <SelectValue placeholder={`Predeterminado (${PRIORITY_LABELS.MEDIUM})`} />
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

              {form.formState.errors.root ? (
                <FieldError>{form.formState.errors.root.message}</FieldError>
              ) : null}

              <div className="flex flex-wrap gap-2">
                <Button type="submit" disabled={form.formState.isSubmitting}>
                  {form.formState.isSubmitting ? (
                    <>
                      <Spinner data-icon="inline-start" className="size-4" />
                      Creandoâ¦
                    </>
                  ) : (
                    "Crear issue"
                  )}
                </Button>
                <DiscardChangesDialog
                  href="/dashboard/issues"
                  dirty={form.formState.isDirty}
                />
              </div>
            </FieldGroup>
          </form>
        ) : null}

        {!projectsLoading && projects.length === 0 && !projectsError ? (
          <div className="mt-4">
            <Link
              href="/dashboard/issues"
              className={cn(buttonVariants({ variant: "outline" }))}
            >
              Cancelar
            </Link>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
