import { apiRequest } from "@/lib/api/client";
import type {
  ActivityLog,
  BulkUpdateIssuesInput,
  CreateIssueInput,
  Issue,
  IssuePriority,
  IssueStatus,
  PaginatedResponse,
  UpdateIssueInput,
} from "@/lib/api/types";

export type ListIssuesParams = {
  projectId: string;
  token: string;
  q?: string;
  status?: IssueStatus | "all";
  priority?: IssuePriority | "all";
  page?: number;
  pageSize?: number;
};

export type ListAllIssuesParams = {
  token: string;
  /** Si se omite, incluye issues de todos los proyectos del usuario */
  projectId?: string;
  q?: string;
  status?: IssueStatus | "all";
  priority?: IssuePriority | "all";
  labelId?: string;
  page?: number;
  pageSize?: number;
};

export async function listIssues({
  projectId,
  token,
  q,
  status,
  priority,
  page = 1,
  pageSize = 10,
}: ListIssuesParams): Promise<PaginatedResponse<Issue>> {
  const params = new URLSearchParams();
  if (q?.trim()) params.set("q", q.trim());
  if (status && status !== "all") params.set("status", status);
  if (priority && priority !== "all") params.set("priority", priority);
  params.set("page", String(page));
  params.set("pageSize", String(pageSize));

  return apiRequest<PaginatedResponse<Issue>>(
    `/projects/${projectId}/issues?${params.toString()}`,
    {
      method: "GET",
      token,
    },
  );
}

export async function listAllIssues({
  token,
  projectId,
  q,
  status,
  priority,
  labelId,
  page = 1,
  pageSize = 50,
}: ListAllIssuesParams): Promise<PaginatedResponse<Issue>> {
  const params = new URLSearchParams();
  if (projectId) params.set("projectId", projectId);
  if (q?.trim()) params.set("q", q.trim());
  if (status && status !== "all") params.set("status", status);
  if (priority && priority !== "all") params.set("priority", priority);
  if (labelId) params.set("labelId", labelId);
  params.set("page", String(page));
  params.set("pageSize", String(pageSize));

  return apiRequest<PaginatedResponse<Issue>>(`/issues?${params.toString()}`, {
    method: "GET",
    token,
  });
}

export async function createIssue({
  projectId,
  token,
  body,
}: {
  projectId: string;
  token: string;
  body: CreateIssueInput;
}): Promise<Issue> {
  return apiRequest<Issue>(`/projects/${projectId}/issues`, {
    method: "POST",
    token,
    body,
  });
}

export async function getIssue({
  issueId,
  token,
}: {
  issueId: string;
  token: string;
}): Promise<Issue> {
  return apiRequest<Issue>(`/issues/${issueId}`, {
    method: "GET",
    token,
  });
}

export async function updateIssue({
  issueId,
  token,
  body,
}: {
  issueId: string;
  token: string;
  body: UpdateIssueInput;
}): Promise<Issue> {
  return apiRequest<Issue>(`/issues/${issueId}`, {
    method: "PATCH",
    token,
    body,
  });
}

export async function deleteIssue({
  issueId,
  token,
}: {
  issueId: string;
  token: string;
}): Promise<void> {
  return apiRequest<void>(`/issues/${issueId}`, {
    method: "DELETE",
    token,
  });
}

export async function bulkUpdateIssues({
  token,
  body,
}: {
  token: string;
  body: BulkUpdateIssuesInput;
}): Promise<{ updated: number }> {
  return apiRequest<{ updated: number }>("/issues/bulk", {
    method: "PATCH",
    token,
    body,
  });
}

export async function listIssueActivity({
  issueId,
  token,
  page = 1,
  pageSize = 10,
}: {
  issueId: string;
  token: string;
  page?: number;
  pageSize?: number;
}): Promise<PaginatedResponse<ActivityLog>> {
  const params = new URLSearchParams();
  params.set("page", String(page));
  params.set("pageSize", String(pageSize));

  return apiRequest<PaginatedResponse<ActivityLog>>(
    `/issues/${issueId}/activity?${params.toString()}`,
    {
      method: "GET",
      token,
    },
  );
}
