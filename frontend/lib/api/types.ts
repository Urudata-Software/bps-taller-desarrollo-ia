export type User = {
  id: string;
  email: string;
  displayName: string | null;
  createdAt: string;
  updatedAt: string;
};

export type AuthPayload = {
  token: string;
  user: User;
};

export type IssueStatus = "TODO" | "IN_PROGRESS" | "DONE";
export type IssuePriority = "LOW" | "MEDIUM" | "HIGH";

export type Project = {
  id: string;
  name: string;
  key: string;
  description: string | null;
  createdAt: string;
  updatedAt: string;
  createdById: string;
};

export type ProjectMemberRole = "OWNER" | "MEMBER";

export type ProjectMember = {
  userId: string;
  role: string;
  user: Pick<User, "id" | "email" | "displayName">;
};

export type ProjectLabel = {
  id: string;
  projectId: string;
  name: string;
  color: string | null;
  createdAt: string;
};

/** GET /projects/:projectId */
export type ProjectDetail = Project & {
  members: ProjectMember[];
  labels: ProjectLabel[];
};

/** Body for POST /projects */
export type CreateProjectInput = {
  name: string;
  key: string;
  description?: string;
};

/** Body for PATCH /projects/:projectId */
export type UpdateProjectInput = Partial<CreateProjectInput>;

export type IssueLabel = {
  issueId: string;
  labelId: string;
  label?: ProjectLabel;
};

export type Issue = {
  id: string;
  projectId: string;
  title: string;
  description: string | null;
  status: IssueStatus;
  priority: IssuePriority;
  assigneeId: string | null;
  createdById: string;
  createdAt: string;
  updatedAt: string;
  assignee?: Pick<User, "id" | "email" | "displayName"> | null;
  /** Present when listing via GET /issues */
  project?: Project;
  issueLabels?: IssueLabel[];
};

export type PaginatedResponse<T> = {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
};

/** Body for POST /projects/:projectId/issues */
export type CreateIssueInput = {
  title: string;
  description?: string;
  status?: IssueStatus;
  priority?: IssuePriority;
  assigneeId?: string | null;
  labelIds?: string[];
};

/** Body for PATCH /issues/:issueId */
export type UpdateIssueInput = Partial<CreateIssueInput>;

export type Comment = {
  id: string;
  issueId: string;
  authorId: string;
  body: string;
  createdAt: string;
  updatedAt: string;
  author?: Pick<User, "id" | "email" | "displayName">;
};

/** Body for POST /projects/:projectId/members */
export type AddProjectMemberInput = {
  email: string;
  role?: ProjectMemberRole;
};

/** Body for POST /projects/:projectId/labels */
export type CreateLabelInput = {
  name: string;
  color?: string;
};

/** Body for PATCH /issues/bulk */
export type BulkUpdateIssuesInput = {
  ids: string[];
  status?: IssueStatus;
  priority?: IssuePriority;
};

export type ActivityType = "CREATED" | "UPDATED";

export type ActivityLog = {
  id: string;
  issueId: string;
  userId: string;
  type: ActivityType;
  field: string | null;
  oldValue: string | null;
  newValue: string | null;
  createdAt: string;
  user?: Pick<User, "id" | "email" | "displayName">;
};

/** Response of GET /search */
export type SearchResult = {
  projects: Project[];
  issues: Issue[];
};
