"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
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
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { ApiError } from "@/lib/api/client";
import { createProject } from "@/lib/api/projects";
import type { CreateProjectInput } from "@/lib/api/types";
import { useAuth } from "@/lib/auth/auth-provider";
import {
  type CreateProjectFormValues,
  createProjectFormSchema,
} from "@/lib/validations/project";
import { cn } from "@/lib/utils";

export function CreateProjectForm() {
  const router = useRouter();
  const { token } = useAuth();

  const form = useForm<CreateProjectFormValues>({
    resolver: zodResolver(createProjectFormSchema),
    defaultValues: {
      name: "",
      key: "",
      description: "",
    },
  });

  const onSubmit = form.handleSubmit(async (data) => {
    if (!token) return;
    try {
      const body: CreateProjectInput = {
        name: data.name.trim(),
        key: data.key,
      };
      const desc = data.description.trim();
      if (desc) body.description = desc;

      const created = await createProject({ token, body });
      form.clearErrors();
      toast.success("Proyecto creado");
      router.push(`/dashboard/projects/${created.id}`);
      router.refresh();
    } catch (err) {
      const message =
        err instanceof ApiError ? err.message : "No se pudo crear el proyecto.";
      form.setError("root", { message });
      toast.error(message);
    }
  });

  if (!token) {
    return (
      <Card className="w-full">
        <CardHeader>
          <CardTitle>Nuevo proyecto</CardTitle>
          <CardDescription>Iniciá sesión para crear un proyecto.</CardDescription>
        </CardHeader>
        <CardContent>
          <Link href="/dashboard/projects" className={cn(buttonVariants({ variant: "outline" }))}>
            Volver al listado
          </Link>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>Nuevo proyecto</CardTitle>
        <CardDescription>
          La clave es un identificador corto en mayúsculas (por ejemplo CURS01). La Descripción es
          opcional.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={onSubmit} className="contents">
          <FieldGroup>
            <Field data-invalid={!!form.formState.errors.name}>
              <FieldLabel htmlFor="project-name">Nombre</FieldLabel>
              <Input
                id="project-name"
                type="text"
                autoComplete="off"
                aria-invalid={!!form.formState.errors.name}
                disabled={form.formState.isSubmitting}
                {...form.register("name")}
              />
              <FieldError errors={[form.formState.errors.name]} />
            </Field>

            <Field data-invalid={!!form.formState.errors.key}>
              <FieldLabel htmlFor="project-key">Clave</FieldLabel>
              <Input
                id="project-key"
                type="text"
                autoComplete="off"
                aria-invalid={!!form.formState.errors.key}
                disabled={form.formState.isSubmitting}
                className="font-mono uppercase"
                {...form.register("key")}
              />
              <FieldError errors={[form.formState.errors.key]} />
            </Field>

            <Field data-invalid={!!form.formState.errors.description}>
              <FieldLabel htmlFor="project-description">Descripción (opcional)</FieldLabel>
              <Textarea
                id="project-description"
                rows={4}
                aria-invalid={!!form.formState.errors.description}
                disabled={form.formState.isSubmitting}
                {...form.register("description")}
              />
              <FieldError errors={[form.formState.errors.description]} />
            </Field>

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
                  "Crear proyecto"
                )}
              </Button>
              <DiscardChangesDialog
                href="/dashboard/projects"
                dirty={form.formState.isDirty}
              />
            </div>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  );
}
