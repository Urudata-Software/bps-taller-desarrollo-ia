"use client";

import { useState } from "react";
import { toast } from "sonner";

import { ConfirmDeleteDialog } from "@/components/confirm-delete-dialog";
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
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { ApiError } from "@/lib/api/client";
import {
  addProjectMember,
  removeProjectMember,
  updateProjectMember,
} from "@/lib/api/projects";
import type { ProjectMember, ProjectMemberRole } from "@/lib/api/types";
import { useAuth } from "@/lib/auth/auth-provider";

const ROLE_ITEMS = [
  { value: "MEMBER", label: "Miembro" },
  { value: "OWNER", label: "Dueño" },
] as const;

export function ProjectMembersCard({
  projectId,
  members,
  isOwner,
  onChanged,
}: {
  projectId: string;
  members: ProjectMember[];
  isOwner: boolean;
  onChanged: () => Promise<void>;
}) {
  const { token, user } = useAuth();
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<ProjectMemberRole>("MEMBER");
  const [isInviting, setIsInviting] = useState(false);
  const [updatingUserId, setUpdatingUserId] = useState<string | null>(null);

  async function handleInvite(event: React.FormEvent) {
    event.preventDefault();
    if (!token) return;
    const email = inviteEmail.trim().toLowerCase();
    if (!email) return;
    setIsInviting(true);
    try {
      await addProjectMember({
        token,
        projectId,
        body: { email, role: inviteRole },
      });
      setInviteEmail("");
      setInviteRole("MEMBER");
      await onChanged();
      toast.success("Miembro agregado");
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "No se pudo agregar el miembro.",
      );
    } finally {
      setIsInviting(false);
    }
  }

  async function handleRoleChange(userId: string, role: ProjectMemberRole) {
    if (!token) return;
    setUpdatingUserId(userId);
    try {
      await updateProjectMember({ token, projectId, userId, role });
      await onChanged();
      toast.success("Rol actualizado");
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "No se pudo actualizar el rol.",
      );
    } finally {
      setUpdatingUserId(null);
    }
  }

  async function handleRemove(userId: string) {
    if (!token) return;
    try {
      await removeProjectMember({ token, projectId, userId });
      await onChanged();
      toast.success("Miembro eliminado");
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "No se pudo eliminar el miembro.",
      );
      throw err;
    }
  }

  return (
    <Card data-testid="project-members">
      <CardHeader>
        <CardTitle>Miembros</CardTitle>
        <CardDescription>
          {isOwner
            ? "Invitá personas por email y administrá sus roles."
            : "Integrantes con acceso al proyecto."}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {members.length === 0 ? (
          <p className="text-sm text-muted-foreground">Sin miembros listados.</p>
        ) : (
          <ul className="flex flex-col gap-2 text-sm">
            {members.map((m) => {
              const label = m.user.displayName ?? m.user.email;
              const isSelf = m.userId === user?.id;
              return (
                <li
                  key={m.userId}
                  className="flex flex-wrap items-center gap-2"
                  data-testid="member-item"
                >
                  <span className="min-w-[10rem]">
                    {label}
                    {isSelf ? (
                      <span className="text-muted-foreground"> (vos)</span>
                    ) : null}
                  </span>
                  {isOwner ? (
                    <>
                      <Select
                        items={[...ROLE_ITEMS]}
                        value={m.role}
                        disabled={updatingUserId === m.userId}
                        onValueChange={(value) => {
                          if (value === null || value === m.role) return;
                          void handleRoleChange(m.userId, value as ProjectMemberRole);
                        }}
                      >
                        <SelectTrigger
                          className="w-[9rem]"
                          aria-label={`Rol de ${label}`}
                        >
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectGroup>
                            {ROLE_ITEMS.map((item) => (
                              <SelectItem key={item.value} value={item.value}>
                                {item.label}
                              </SelectItem>
                            ))}
                          </SelectGroup>
                        </SelectContent>
                      </Select>
                      {updatingUserId === m.userId ? (
                        <Spinner className="size-4 text-muted-foreground" />
                      ) : null}
                      <ConfirmDeleteDialog
                        triggerLabel="Quitar"
                        triggerVariant="ghost"
                        triggerSize="sm"
                        title={`¿Quitar a ${label}?`}
                        description="Perderá el acceso al proyecto y sus issues."
                        confirmLabel="Quitar"
                        onConfirm={() => handleRemove(m.userId)}
                      />
                    </>
                  ) : (
                    <Badge variant={m.role === "OWNER" ? "default" : "secondary"}>
                      {m.role === "OWNER" ? "Dueño" : "Miembro"}
                    </Badge>
                  )}
                </li>
              );
            })}
          </ul>
        )}

        {isOwner ? (
          <form
            onSubmit={handleInvite}
            className="flex flex-col gap-2 border-t pt-4 sm:flex-row sm:items-center"
          >
            <Input
              type="email"
              placeholder="email@ejemplo.com"
              value={inviteEmail}
              onChange={(event) => setInviteEmail(event.target.value)}
              disabled={isInviting}
              aria-label="Email del nuevo miembro"
              className="sm:max-w-[16rem]"
            />
            <Select
              items={[...ROLE_ITEMS]}
              value={inviteRole}
              onValueChange={(value) => {
                if (value === null) return;
                setInviteRole(value as ProjectMemberRole);
              }}
              disabled={isInviting}
            >
              <SelectTrigger className="w-[9rem]" aria-label="Rol del nuevo miembro">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {ROLE_ITEMS.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
            <Button
              type="submit"
              disabled={isInviting || inviteEmail.trim().length === 0}
            >
              {isInviting ? (
                <>
                  <Spinner data-icon="inline-start" className="size-4" />
                  Invitando…
                </>
              ) : (
                "Invitar"
              )}
            </Button>
          </form>
        ) : null}
      </CardContent>
    </Card>
  );
}
