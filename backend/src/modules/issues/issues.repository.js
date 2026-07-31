const { prisma } = require("../../shared/db/prisma");

async function createIssue(data) {
  return prisma.issue.create({
    data,
    include: { issueLabels: true },
  });
}

async function countIssues(where) {
  return prisma.issue.count({ where });
}

async function findIssues(where, { skip, take }) {
  return prisma.issue.findMany({
    where,
    skip,
    take,
    orderBy: { createdAt: "desc" },
    include: { assignee: true, issueLabels: { include: { label: true } } },
  });
}

async function findIssuesWithProject(where, { skip, take }) {
  return prisma.issue.findMany({
    where,
    skip,
    take,
    orderBy: { updatedAt: "desc" },
    include: {
      assignee: true,
      project: true,
      issueLabels: { include: { label: true } },
    },
  });
}

async function findIssueById(issueId) {
  return prisma.issue.findUnique({
    where: { id: issueId },
    include: { assignee: true, comments: true, issueLabels: { include: { label: true } } },
  });
}

async function findIssueByIdBrief(issueId) {
  return prisma.issue.findUnique({ where: { id: issueId } });
}

async function updateIssue(issueId, data) {
  return prisma.issue.update({
    where: { id: issueId },
    data,
    include: { issueLabels: true },
  });
}

async function deleteIssue(issueId) {
  return prisma.issue.delete({ where: { id: issueId } });
}

async function createLabel(data) {
  return prisma.label.create({ data });
}

async function findIssuesByIdsBrief(issueIds) {
  return prisma.issue.findMany({ where: { id: { in: issueIds } } });
}

async function updateManyIssues(issueIds, data) {
  return prisma.issue.updateMany({
    where: { id: { in: issueIds } },
    data,
  });
}

async function createActivityEntries(entries) {
  if (entries.length === 0) return;
  await prisma.activityLog.createMany({ data: entries });
}

async function countActivity(issueId) {
  return prisma.activityLog.count({ where: { issueId } });
}

async function findActivity(issueId, { skip, take }) {
  return prisma.activityLog.findMany({
    where: { issueId },
    skip,
    take,
    orderBy: { createdAt: "desc" },
    include: { user: true },
  });
}

module.exports = {
  createIssue,
  countIssues,
  findIssues,
  findIssuesWithProject,
  findIssueById,
  findIssueByIdBrief,
  updateIssue,
  deleteIssue,
  createLabel,
  findIssuesByIdsBrief,
  updateManyIssues,
  createActivityEntries,
  countActivity,
  findActivity,
};
