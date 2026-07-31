import { apiRequest } from "@/lib/api/client";
import type { Comment, PaginatedResponse } from "@/lib/api/types";

export async function listComments({
  issueId,
  token,
  page = 1,
  pageSize = 10,
}: {
  issueId: string;
  token: string;
  page?: number;
  pageSize?: number;
}): Promise<PaginatedResponse<Comment>> {
  const params = new URLSearchParams();
  params.set("page", String(page));
  params.set("pageSize", String(pageSize));

  return apiRequest<PaginatedResponse<Comment>>(
    `/issues/${issueId}/comments?${params.toString()}`,
    {
      method: "GET",
      token,
    },
  );
}

export async function createComment({
  issueId,
  token,
  body,
}: {
  issueId: string;
  token: string;
  body: string;
}): Promise<Comment> {
  return apiRequest<Comment>(`/issues/${issueId}/comments`, {
    method: "POST",
    token,
    body: { body },
  });
}

export async function updateComment({
  issueId,
  commentId,
  token,
  body,
}: {
  issueId: string;
  commentId: string;
  token: string;
  body: string;
}): Promise<Comment> {
  return apiRequest<Comment>(`/issues/${issueId}/comments/${commentId}`, {
    method: "PATCH",
    token,
    body: { body },
  });
}

export async function deleteComment({
  issueId,
  commentId,
  token,
}: {
  issueId: string;
  commentId: string;
  token: string;
}): Promise<void> {
  return apiRequest<void>(`/issues/${issueId}/comments/${commentId}`, {
    method: "DELETE",
    token,
  });
}
