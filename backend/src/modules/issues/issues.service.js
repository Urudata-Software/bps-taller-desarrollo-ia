const { HttpError } = require("../../shared/errors/httpError");
const projectsRepository = require("../projects/projects.repository");
const repository = require("./issues.repository");

async function assertProjectAccess(projectId, userId) {
  const project = await projectsRepository.findProjectByIdForUser(projectId, userId);
  if (!project) throw new HttpError(404, "Project not found");
  return project;
}

async function assertAssigneeIsMember(projectId, assigneeId) {
  if (!assigneeId) return;
  const member = await projectsRepository.findMembership(projectId, assigneeId);
  if (!member) throw new HttpError(400, "Assignee must be a project member");
}

async function getIssueForUser(issueId, userId) {
  const issue = await repository.findIssueById(issueId);
  if (!issue) throw new HttpError(404, "Issue not found");
  const project = await projectsRepository.findProjectByIdForUser(issue.projectId, userId);
  if (!project) throw new HttpError(404, "Issue not found");
  return issue;
}

async function getIssueBriefForUser(issueId, userId) {
  const issue = await repository.findIssueByIdBrief(issueId);
  if (!issue) throw new HttpError(404, "Issue not found");
  const project = await projectsRepository.findProjectByIdForUser(issue.projectId, userId);
  if (!project) throw new HttpError(404, "Issue not found");
  return issue;
}

const TRACKED_FIELDS = ["title", "description", "status", "priority", "assigneeId"];

function buildUpdateActivityEntries(existing, body, userId) {
  const entries = [];
  for (const field of TRACKED_FIELDS) {
    if (body[field] === undefined) continue;
    const oldValue = existing[field] ?? null;
    const newValue = body[field] ?? null;
    if (oldValue === newValue) continue;
    entries.push({
      issueId: existing.id,
      userId,
      type: "UPDATED",
      field,
      oldValue: oldValue === null ? null : String(oldValue).slice(0, 200),
      newValue: newValue === null ? null : String(newValue).slice(0, 200),
    });
  }
  if (body.labelIds !== undefined) {
    entries.push({
      issueId: existing.id,
      userId,
      type: "UPDATED",
      field: "labels",
      oldValue: null,
      newValue: null,
    });
  }
  return entries;
}

async function createIssue(projectId, body, userId) {
  await assertProjectAccess(projectId, userId);
  await assertAssigneeIsMember(projectId, body.assigneeId ?? null);

  const data = {
    projectId,
    title: body.title,
    description: body.description,
    status: body.status ?? "TODO",
    priority: body.priority ?? "MEDIUM",
    assigneeId: body.assigneeId ?? null,
    createdById: userId,
    issueLabels: body.labelIds?.length
      ? { create: body.labelIds.map((labelId) => ({ labelId })) }
      : undefined,
  };

  const issue = await repository.createIssue(data);
  await repository.createActivityEntries([
    { issueId: issue.id, userId, type: "CREATED" },
  ]);
  return issue;
}

async function listIssues(projectId, userId, query) {
  await assertProjectAccess(projectId, userId);

  const where = {
    projectId,
    status: query.status,
    priority: query.priority,
    assigneeId: query.assigneeId,
    issueLabels: query.labelId ? { some: { labelId: query.labelId } } : undefined,
    OR: query.q ? [{ title: { contains: query.q } }, { description: { contains: query.q } }] : undefined,
  };

  const [total, issues] = await Promise.all([
    repository.countIssues(where),
    repository.findIssues(where, {
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
    }),
  ]);

  return { items: issues, total, page: query.page, pageSize: query.pageSize };
}

async function listAllAccessibleIssues(userId, query) {
  const projects = await projectsRepository.findProjectsByUser(userId);
  const projectIds = projects.map((p) => p.id);
  if (projectIds.length === 0) {
    return { items: [], total: 0, page: query.page, pageSize: query.pageSize };
  }

  let projectFilter;
  if (query.projectId) {
    if (!projectIds.includes(query.projectId)) {
      throw new HttpError(404, "Project not found");
    }
    projectFilter = query.projectId;
  } else {
    projectFilter = { in: projectIds };
  }

  const where = { projectId: projectFilter };
  if (query.status) where.status = query.status;
  if (query.priority) where.priority = query.priority;
  if (query.assigneeId) where.assigneeId = query.assigneeId;
  if (query.labelId) where.issueLabels = { some: { labelId: query.labelId } };
  if (query.q?.trim()) {
    const term = query.q.trim();
    where.OR = [{ title: { contains: term } }, { description: { contains: term } }];
  }

  const [total, issues] = await Promise.all([
    repository.countIssues(where),
    repository.findIssuesWithProject(where, {
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
    }),
  ]);

  return { items: issues, total, page: query.page, pageSize: query.pageSize };
}

async function getIssue(issueId, userId) {
  return getIssueForUser(issueId, userId);
}

async function updateIssue(issueId, body, userId) {
  const existing = await getIssueBriefForUser(issueId, userId);
  if (body.assigneeId !== undefined) {
    await assertAssigneeIsMember(existing.projectId, body.assigneeId);
  }

  const data = {
    title: body.title,
    description: body.description,
    status: body.status,
    priority: body.priority,
    assigneeId: body.assigneeId,
    issueLabels: body.labelIds
      ? {
          deleteMany: {},
          create: body.labelIds.map((labelId) => ({ labelId })),
        }
      : undefined,
  };

  const updated = await repository.updateIssue(issueId, data);
  await repository.createActivityEntries(
    buildUpdateActivityEntries(existing, body, userId),
  );
  return updated;
}

async function bulkUpdateIssues(body, userId) {
  const projects = await projectsRepository.findProjectsByUser(userId);
  const accessibleProjectIds = new Set(projects.map((p) => p.id));

  const uniqueIds = [...new Set(body.ids)];
  const issues = await repository.findIssuesByIdsBrief(uniqueIds);
  const allAccessible =
    issues.length === uniqueIds.length &&
    issues.every((issue) => accessibleProjectIds.has(issue.projectId));
  if (!allAccessible) throw new HttpError(404, "Some issues were not found");

  const data = {};
  if (body.status !== undefined) data.status = body.status;
  if (body.priority !== undefined) data.priority = body.priority;

  await repository.updateManyIssues(uniqueIds, data);

  const entries = [];
  for (const issue of issues) {
    if (body.status !== undefined && issue.status !== body.status) {
      entries.push({
        issueId: issue.id,
        userId,
        type: "UPDATED",
        field: "status",
        oldValue: issue.status,
        newValue: body.status,
      });
    }
    if (body.priority !== undefined && issue.priority !== body.priority) {
      entries.push({
        issueId: issue.id,
        userId,
        type: "UPDATED",
        field: "priority",
        oldValue: issue.priority,
        newValue: body.priority,
      });
    }
  }
  await repository.createActivityEntries(entries);

  return { updated: uniqueIds.length };
}

async function listActivity(issueId, userId, query) {
  await getIssueBriefForUser(issueId, userId);

  const [total, items] = await Promise.all([
    repository.countActivity(issueId),
    repository.findActivity(issueId, {
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
    }),
  ]);

  return { items, total, page: query.page, pageSize: query.pageSize };
}

async function removeIssue(issueId, userId) {
  await getIssueBriefForUser(issueId, userId);
  await repository.deleteIssue(issueId);
}

async function createLabel(projectId, body, userId) {
  await assertProjectAccess(projectId, userId);
  return repository.createLabel({
    projectId,
    name: body.name,
    color: body.color ?? null,
  });
}

module.exports = {
  createIssue,
  listIssues,
  listAllAccessibleIssues,
  getIssue,
  updateIssue,
  removeIssue,
  createLabel,
  bulkUpdateIssues,
  listActivity,
};
