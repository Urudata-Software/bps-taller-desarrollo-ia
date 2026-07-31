"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

import { ConfirmDeleteDialog } from "@/components/confirm-delete-dialog";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { ApiError } from "@/lib/api/client";
import {
  createComment,
  deleteComment,
  listComments,
  updateComment,
} from "@/lib/api/comments";
import type { Comment } from "@/lib/api/types";
import { useAuth } from "@/lib/auth/auth-provider";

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

export function IssueComments({ issueId }: { issueId: string }) {
  const { token, user } = useAuth();
  const [comments, setComments] = useState<Comment[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [draft, setDraft] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState("");
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  const reload = useCallback(async () => {
    if (!token) return;
    const first = await listComments({ issueId, token, page: 1, pageSize: PAGE_SIZE });
    setComments(first.items);
    setTotal(first.total);
    setPage(1);
  }, [issueId, token]);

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
        const result = await listComments({ issueId, token, page: 1, pageSize: PAGE_SIZE });
        if (!cancelled) {
          setComments(result.items);
          setTotal(result.total);
          setPage(1);
        }
      } catch (err) {
        if (!cancelled) {
          setLoadError(
            err instanceof ApiError ? err.message : "No se pudieron cargar los comentarios.",
          );
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [issueId, token]);

  async function handleLoadMore() {
    if (!token) return;
    setIsLoadingMore(true);
    try {
      const next = await listComments({ issueId, token, page: page + 1, pageSize: PAGE_SIZE });
      setComments((prev) => [...prev, ...next.items]);
      setTotal(next.total);
      setPage(next.page);
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "No se pudieron cargar más comentarios.",
      );
    } finally {
      setIsLoadingMore(false);
    }
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!token) return;
    const body = draft.trim();
    if (!body) return;
    setIsSubmitting(true);
    try {
      await createComment({ issueId, token, body });
      setDraft("");
      await reload();
      toast.success("Comentario agregado");
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "No se pudo agregar el comentario.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  function startEditing(comment: Comment) {
    setEditingId(comment.id);
    setEditDraft(comment.body);
  }

  async function handleSaveEdit(commentId: string) {
    if (!token) return;
    const body = editDraft.trim();
    if (!body) return;
    setIsSavingEdit(true);
    try {
      const updated = await updateComment({ issueId, commentId, token, body });
      setComments((prev) =>
        prev.map((c) => (c.id === commentId ? { ...c, ...updated } : c)),
      );
      setEditingId(null);
      toast.success("Comentario actualizado");
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "No se pudo actualizar el comentario.",
      );
    } finally {
      setIsSavingEdit(false);
    }
  }

  async function handleDelete(commentId: string) {
    if (!token) return;
    try {
      await deleteComment({ issueId, commentId, token });
      await reload();
      toast.success("Comentario eliminado");
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "No se pudo eliminar el comentario.",
      );
      throw err;
    }
  }

  if (!token) return null;

  return (
    <Card data-testid="issue-comments">
      <CardHeader>
        <CardTitle>Comentarios</CardTitle>
        <CardDescription>
          {total === 0 ? "Sin comentarios todavía." : `${total} comentario${total === 1 ? "" : "s"}.`}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {isLoading ? (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Spinner className="size-4" />
            Cargando comentarios…
          </div>
        ) : loadError ? (
          <p className="text-sm text-destructive">{loadError}</p>
        ) : comments.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Sé el primero en comentar este issue.
          </p>
        ) : (
          <ul className="flex flex-col gap-3">
            {comments.map((comment) => {
              const isAuthor = user?.id === comment.authorId;
              const isEditing = editingId === comment.id;
              return (
                <li
                  key={comment.id}
                  className="rounded-lg border border-border bg-muted/20 p-3"
                  data-testid="comment-item"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-medium">
                      {comment.author?.displayName ?? comment.author?.email ?? "Usuario"}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {formatDateTime(comment.createdAt)}
                      {comment.updatedAt !== comment.createdAt ? " (editado)" : null}
                    </p>
                  </div>
                  {isEditing ? (
                    <div className="mt-2 flex flex-col gap-2">
                      <Textarea
                        rows={3}
                        value={editDraft}
                        onChange={(event) => setEditDraft(event.target.value)}
                        disabled={isSavingEdit}
                        aria-label="Editar comentario"
                      />
                      <div className="flex gap-2">
                        <Button
                          type="button"
                          size="sm"
                          disabled={isSavingEdit || editDraft.trim().length === 0}
                          onClick={() => void handleSaveEdit(comment.id)}
                        >
                          {isSavingEdit ? (
                            <>
                              <Spinner data-icon="inline-start" className="size-4" />
                              Guardando…
                            </>
                          ) : (
                            "Guardar"
                          )}
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={isSavingEdit}
                          onClick={() => setEditingId(null)}
                        >
                          Cancelar
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <p className="mt-1 text-sm whitespace-pre-wrap">{comment.body}</p>
                      {isAuthor ? (
                        <div className="mt-2 flex gap-2">
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={() => startEditing(comment)}
                          >
                            Editar
                          </Button>
                          <ConfirmDeleteDialog
                            triggerLabel="Eliminar"
                            triggerVariant="ghost"
                            triggerSize="sm"
                            title="¿Eliminar comentario?"
                            description="Esta acción no se puede deshacer."
                            onConfirm={() => handleDelete(comment.id)}
                          />
                        </div>
                      ) : null}
                    </>
                  )}
                </li>
              );
            })}
          </ul>
        )}

        {!isLoading && !loadError && comments.length < total ? (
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
              `Cargar más (${comments.length} de ${total})`
            )}
          </Button>
        ) : null}

        <form onSubmit={handleSubmit} className="flex flex-col gap-2 border-t pt-4">
          <Textarea
            rows={3}
            placeholder="Escribí un comentario…"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            disabled={isSubmitting}
            aria-label="Nuevo comentario"
            maxLength={1000}
          />
          <Button
            type="submit"
            className="self-start"
            disabled={isSubmitting || draft.trim().length === 0}
          >
            {isSubmitting ? (
              <>
                <Spinner data-icon="inline-start" className="size-4" />
                Comentando…
              </>
            ) : (
              "Comentar"
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
