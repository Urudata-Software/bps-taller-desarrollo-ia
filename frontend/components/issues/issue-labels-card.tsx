"use client";

import { useState } from "react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";
import { ApiError } from "@/lib/api/client";
import { updateIssue } from "@/lib/api/issues";
import type { ProjectLabel } from "@/lib/api/types";
import { useAuth } from "@/lib/auth/auth-provider";

export function IssueLabelsCard({
  issueId,
  projectLabels,
  assignedLabelIds,
  onChanged,
}: {
  issueId: string;
  projectLabels: ProjectLabel[];
  assignedLabelIds: string[];
  onChanged: () => Promise<void>;
}) {
  const { token } = useAuth();
  const [pendingLabelId, setPendingLabelId] = useState<string | null>(null);

  async function handleToggle(labelId: string) {
    if (!token || pendingLabelId) return;
    const isAssigned = assignedLabelIds.includes(labelId);
    const next = isAssigned
      ? assignedLabelIds.filter((id) => id !== labelId)
      : [...assignedLabelIds, labelId];
    setPendingLabelId(labelId);
    try {
      await updateIssue({ issueId, token, body: { labelIds: next } });
      await onChanged();
      toast.success(isAssigned ? "Etiqueta quitada" : "Etiqueta asignada");
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "No se pudo actualizar la etiqueta.",
      );
    } finally {
      setPendingLabelId(null);
    }
  }

  return (
    <Card data-testid="issue-labels">
      <CardHeader>
        <CardTitle>Etiquetas</CardTitle>
        <CardDescription>
          {projectLabels.length === 0
            ? "El proyecto no tiene etiquetas. Crealas desde el detalle del proyecto."
            : "Hacé clic en una etiqueta para asignarla o quitarla."}
        </CardDescription>
      </CardHeader>
      {projectLabels.length > 0 ? (
        <CardContent>
          <ul className="flex flex-wrap gap-2">
            {projectLabels.map((label) => {
              const isAssigned = assignedLabelIds.includes(label.id);
              const isPending = pendingLabelId === label.id;
              return (
                <li key={label.id}>
                  <button
                    type="button"
                    onClick={() => void handleToggle(label.id)}
                    disabled={pendingLabelId !== null}
                    aria-pressed={isAssigned}
                    aria-label={`Etiqueta ${label.name}${isAssigned ? " asignada" : ""}`}
                    className="cursor-pointer disabled:cursor-default"
                  >
                    <Badge variant={isAssigned ? "default" : "outline"}>
                      {label.color ? (
                        <span
                          className="mr-1 inline-block size-2 rounded-full"
                          style={{ backgroundColor: label.color }}
                          aria-hidden
                        />
                      ) : null}
                      {label.name}
                      {isPending ? <Spinner className="ml-1 size-3" /> : null}
                    </Badge>
                  </button>
                </li>
              );
            })}
          </ul>
        </CardContent>
      ) : null}
    </Card>
  );
}
