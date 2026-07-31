const { prisma } = require("../../shared/db/prisma");

const MAX_RESULTS_PER_TYPE = 5;

async function search(term, userId) {
  const [projects, issues] = await Promise.all([
    prisma.project.findMany({
      where: {
        members: { some: { userId } },
        OR: [{ name: { contains: term } }, { key: { contains: term } }],
      },
      orderBy: { updatedAt: "desc" },
      take: MAX_RESULTS_PER_TYPE,
    }),
    prisma.issue.findMany({
      where: {
        project: { members: { some: { userId } } },
        OR: [{ title: { contains: term } }, { description: { contains: term } }],
      },
      orderBy: { updatedAt: "desc" },
      take: MAX_RESULTS_PER_TYPE,
      include: { project: true },
    }),
  ]);

  return { projects, issues };
}

module.exports = { search };
