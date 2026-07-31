import { apiRequest } from "@/lib/api/client";
import type {
  AddProjectMemberInput,
  CreateLabelInput,
  CreateProjectInput,
  Project,
  ProjectDetail,
  ProjectLabel,
  ProjectMember,
  ProjectMemberRole,
  UpdateProjectInput,
} from "@/lib/api/types";

export async function listProjects(token: string): Promise<Project[]> {
  return apiRequest<Project[]>("/projects", {
    method: "GET",
    token,
  });
}

export async function getProject(
  token: string,
  projectId: string,
): Promise<ProjectDetail> {
  return apiRequest<ProjectDetail>(`/projects/${projectId}`, {
    method: "GET",
    token,
  });
}

export async function createProject({
  token,
  body,
}: {
  token: string;
  body: CreateProjectInput;
}): Promise<Project> {
  return apiRequest<Project>("/projects", {
    method: "POST",
    token,
    body,
  });
}

export async function updateProject({
  token,
  projectId,
  body,
}: {
  token: string;
  projectId: string;
  body: UpdateProjectInput;
}): Promise<Project> {
  return apiRequest<Project>(`/projects/${projectId}`, {
    method: "PATCH",
    token,
    body,
  });
}

export async function deleteProject({
  token,
  projectId,
}: {
  token: string;
  projectId: string;
}): Promise<void> {
  return apiRequest<void>(`/projects/${projectId}`, {
    method: "DELETE",
    token,
  });
}

export async function addProjectMember({
  token,
  projectId,
  body,
}: {
  token: string;
  projectId: string;
  body: AddProjectMemberInput;
}): Promise<ProjectMember> {
  return apiRequest<ProjectMember>(`/projects/${projectId}/members`, {
    method: "POST",
    token,
    body,
  });
}

export async function updateProjectMember({
  token,
  projectId,
  userId,
  role,
}: {
  token: string;
  projectId: string;
  userId: string;
  role: ProjectMemberRole;
}): Promise<ProjectMember> {
  return apiRequest<ProjectMember>(`/projects/${projectId}/members/${userId}`, {
    method: "PATCH",
    token,
    body: { role },
  });
}

export async function removeProjectMember({
  token,
  projectId,
  userId,
}: {
  token: string;
  projectId: string;
  userId: string;
}): Promise<void> {
  return apiRequest<void>(`/projects/${projectId}/members/${userId}`, {
    method: "DELETE",
    token,
  });
}

export async function createLabel({
  token,
  projectId,
  body,
}: {
  token: string;
  projectId: string;
  body: CreateLabelInput;
}): Promise<ProjectLabel> {
  return apiRequest<ProjectLabel>(`/projects/${projectId}/labels`, {
    method: "POST",
    token,
    body,
  });
}
