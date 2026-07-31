"use client";

import { useState } from "react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { ApiError } from "@/lib/api/client";
import { createLabel } from "@/lib/api/projects";
import type { ProjectLabel } from "@/lib/api/types";
import { useAuth } from "@/lib/auth/auth-provider";

export function ProjectLabelsCard({
  projectId,
  labels,
  onChanged,
}: {
  projectId: string;
  labels: ProjectLabel[];
  onChanged: () => Promise<void>;
}) {
  const { token } = useAuth();
  const [name, setName] = useState("");
  const [color, setColor] = useState("");
  const [isCreating, setIsCreating] = useState(false);

  async function handleCreate(event: React.FormEvent) {
    event.preventDefault();
    if (!token) return;
    const trimmedName = name.trim();
    if (!trimmedName) return;
    setIsCreating(true);
    try {
      await createLabel({
        token,
        projectId,
        body: {
          name: trimmedName,
          ...(color.trim() ? { color: color.trim() } : {}),
        },
      });
      setName("");
      setColor("");
      await onChanged();
      toast.success("Etiqueta creada");
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "No se pudo crear la etiqueta.",
      );
    } finally {
      setIsCreating(false);
    }
  }

  return (
    <Card data-testid="project-labels">
      <CardHeader>
        <CardTitle>Etiquetas</CardTitle>
        <CardDescription>
          Labels del proyecto para clasificar issues.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {labels.length === 0 ? (
          <p className="text-sm text-muted-foreground">No hay etiquetas.</p>
        ) : (
          <ul className="flex flex-wrap gap-2 text-sm">
            {labels.map((label) => (
              <li key={label.id} data-testid="label-item">
                <Badge variant="outline">
                  {label.color ? (
                    <span
                      className="mr-1 inline-block size-2 rounded-full"
                      style={{ backgroundColor: label.color }}
                      aria-hidden
                    />
                  ) : null}
                  {label.name}
                </Badge>
              </li>
            ))}
          </ul>
        )}

        <form
          onSubmit={handleCreate}
          className="flex flex-col gap-2 border-t pt-4 sm:flex-row sm:items-center"
        >
          <Input
            type="text"
            placeholder="Nombre (ej: backend)"
            value={name}
            onChange={(event) => setName(event.target.value)}
            disabled={isCreating}
            maxLength={30}
            aria-label="Nombre de la etiqueta"
            className="sm:max-w-[14rem]"
          />
          <Input
            type="text"
            placeholder="Color (ej: #3b82f6)"
            value={color}
            onChange={(event) => setColor(event.target.value)}
            disabled={isCreating}
            maxLength={10}
            aria-label="Color de la etiqueta"
            className="font-mono sm:max-w-[10rem]"
          />
          <Button
            type="submit"
            disabled={isCreating || name.trim().length === 0}
          >
            {isCreating ? (
              <>
                <Spinner data-icon="inline-start" className="size-4" />
                Creando…
              </>
            ) : (
              "Crear etiqueta"
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
