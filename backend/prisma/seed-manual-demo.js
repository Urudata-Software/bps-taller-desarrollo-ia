const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

const MAIN_PROJECT_KEY = "QAPLAY";
const SHARED_PROJECT_KEY = "PERFLAB";

const issueTemplates = [
  {
    title: "Corregir validación del formulario de login",
    description: "El email con espacios al inicio debe normalizarse antes de enviarse.",
    status: "TODO",
    priority: "HIGH",
    labels: ["bug", "frontend"],
  },
  {
    title: "Agregar skeleton al dashboard",
    description: "Mostrar un estado de carga mientras se consultan las estadísticas.",
    status: "TODO",
    priority: "LOW",
    labels: ["frontend"],
  },
  {
    title: "Optimizar consulta del listado de issues",
    description: "Revisar índices y tiempo de respuesta con datasets grandes.",
    status: "TODO",
    priority: "HIGH",
    labels: ["backend", "performance"],
  },
  {
    title: "Documentar flujo de recuperación ante errores",
    description: "Agregar estados vacíos y acciones de reintento.",
    status: "TODO",
    priority: "MEDIUM",
    labels: ["documentation"],
  },
  {
    title: "Implementar filtros combinados",
    description: "Combinar proyecto, estado, prioridad y etiqueta en una búsqueda.",
    status: "IN_PROGRESS",
    priority: "MEDIUM",
    labels: ["frontend", "backend"],
  },
  {
    title: "Investigar latencia del endpoint de búsqueda",
    description: "Medir p95 y p99 con términos frecuentes y poco frecuentes.",
    status: "IN_PROGRESS",
    priority: "HIGH",
    labels: ["performance", "backend"],
  },
  {
    title: "Mejorar accesibilidad del tablero Kanban",
    description: "Agregar operación por teclado como alternativa al drag and drop.",
    status: "IN_PROGRESS",
    priority: "MEDIUM",
    labels: ["frontend", "accessibility"],
  },
  {
    title: "Agregar mensajes de error a acciones masivas",
    description: "Informar qué registros fallaron y cuáles fueron actualizados.",
    status: "IN_PROGRESS",
    priority: "LOW",
    labels: ["bug", "frontend"],
  },
  {
    title: "Crear vista de comentarios",
    description: "Permitir crear, editar y eliminar comentarios propios.",
    status: "DONE",
    priority: "MEDIUM",
    labels: ["frontend"],
  },
  {
    title: "Registrar historial de actividad",
    description: "Guardar cambios de estado, prioridad, asignación y etiquetas.",
    status: "DONE",
    priority: "HIGH",
    labels: ["backend"],
  },
  {
    title: "Agregar confirmación al eliminar proyectos",
    description: "Prevenir eliminaciones accidentales mediante un diálogo.",
    status: "DONE",
    priority: "LOW",
    labels: ["frontend"],
  },
  {
    title: "Preparar documentación OpenAPI",
    description: "Documentar los endpoints incorporados en las olas 1 y 2.",
    status: "DONE",
    priority: "MEDIUM",
    labels: ["documentation", "backend"],
  },
];

async function upsertUser(email, displayName) {
  return prisma.user.upsert({
    where: { email },
    create: { email, displayName },
    update: { displayName },
  });
}

async function removePreviousDemoData() {
  const projects = await prisma.project.findMany({
    where: { key: { in: [MAIN_PROJECT_KEY, SHARED_PROJECT_KEY] } },
    select: { id: true },
  });

  if (projects.length > 0) {
    await prisma.project.deleteMany({
      where: { id: { in: projects.map((project) => project.id) } },
    });
  }
}

async function createMainProject(currentUser, member, secondOwner) {
  const project = await prisma.project.create({
    data: {
      name: "QA Automation Playground",
      key: MAIN_PROJECT_KEY,
      description:
        "Proyecto con datos variados para practicar Playwright y pruebas manuales.",
      createdById: currentUser.id,
      members: {
        create: [
          { userId: currentUser.id, role: "OWNER" },
          { userId: member.id, role: "MEMBER" },
          { userId: secondOwner.id, role: "OWNER" },
        ],
      },
    },
  });

  const labelDefinitions = [
    ["bug", "#ef4444"],
    ["frontend", "#3b82f6"],
    ["backend", "#8b5cf6"],
    ["performance", "#f59e0b"],
    ["documentation", "#64748b"],
    ["accessibility", "#10b981"],
  ];

  const labels = await Promise.all(
    labelDefinitions.map(([name, color]) =>
      prisma.label.create({
        data: { projectId: project.id, name, color },
      }),
    ),
  );
  const labelsByName = Object.fromEntries(labels.map((label) => [label.name, label]));

  const issues = [];
  for (let index = 0; index < issueTemplates.length; index += 1) {
    const template = issueTemplates[index];
    const creator = index % 3 === 0 ? member : currentUser;
    const assignee =
      index % 4 === 0 ? null : index % 2 === 0 ? member.id : currentUser.id;

    const issue = await prisma.issue.create({
      data: {
        projectId: project.id,
        title: template.title,
        description: template.description,
        status: template.status,
        priority: template.priority,
        assigneeId: assignee,
        createdById: creator.id,
        issueLabels: {
          create: template.labels.map((name) => ({
            labelId: labelsByName[name].id,
          })),
        },
      },
    });
    issues.push(issue);

    await prisma.activityLog.create({
      data: {
        issueId: issue.id,
        userId: creator.id,
        type: "CREATED",
      },
    });

    if (template.status !== "TODO") {
      await prisma.activityLog.create({
        data: {
          issueId: issue.id,
          userId: currentUser.id,
          type: "UPDATED",
          field: "status",
          oldValue: "TODO",
          newValue: template.status,
        },
      });
    }
  }

  const conversationIssue = issues[4];
  await prisma.comment.createMany({
    data: [
      {
        issueId: conversationIssue.id,
        authorId: currentUser.id,
        body: "Estoy validando la combinación de filtros antes de cerrar el issue.",
      },
      {
        issueId: conversationIssue.id,
        authorId: member.id,
        body: "Probé estado + prioridad y funciona. Falta revisar el filtro por etiqueta.",
      },
      {
        issueId: conversationIssue.id,
        authorId: secondOwner.id,
        body: "Cuando quede listo, movamos la tarjeta a Hecho desde el tablero.",
      },
    ],
  });

  await prisma.comment.createMany({
    data: [
      {
        issueId: issues[0].id,
        authorId: member.id,
        body: "Puedo reproducirlo usando un email con espacios.",
      },
      {
        issueId: issues[0].id,
        authorId: currentUser.id,
        body: "Gracias. Voy a agregar un trim antes de enviar el formulario.",
      },
    ],
  });

  return { project, issues, labels };
}

async function createSharedProject(currentUser, externalOwner) {
  const project = await prisma.project.create({
    data: {
      name: "Shared Performance Lab",
      key: SHARED_PROJECT_KEY,
      description:
        "Proyecto compartido donde Rivanoff es MEMBER para probar permisos de solo lectura.",
      createdById: externalOwner.id,
      members: {
        create: [
          { userId: externalOwner.id, role: "OWNER" },
          { userId: currentUser.id, role: "MEMBER" },
        ],
      },
    },
  });

  const performanceLabel = await prisma.label.create({
    data: {
      projectId: project.id,
      name: "performance",
      color: "#f59e0b",
    },
  });

  const titles = [
    "Establecer baseline de lectura con 5 VUs",
    "Comparar búsqueda con 1.000 y 10.000 issues",
    "Medir escrituras concurrentes en SQLite",
  ];

  for (let index = 0; index < titles.length; index += 1) {
    const issue = await prisma.issue.create({
      data: {
        projectId: project.id,
        title: titles[index],
        description: "Escenario preparado para prácticas de performance.",
        status: index === 0 ? "DONE" : index === 1 ? "IN_PROGRESS" : "TODO",
        priority: index === 2 ? "HIGH" : "MEDIUM",
        assigneeId: currentUser.id,
        createdById: externalOwner.id,
        issueLabels: { create: [{ labelId: performanceLabel.id }] },
      },
    });
    await prisma.activityLog.create({
      data: {
        issueId: issue.id,
        userId: externalOwner.id,
        type: "CREATED",
      },
    });
  }

  return project;
}

async function main() {
  await removePreviousDemoData();

  const currentUser = await upsertUser(
    "rivanoff@urudatasoftware.com",
    "Rivanoff",
  );
  const member = await upsertUser("qa.member@workshop.dev", "Martina QA");
  const secondOwner = await upsertUser(
    "product.owner@workshop.dev",
    "Olivia Product",
  );
  const externalOwner = await upsertUser(
    "performance.owner@workshop.dev",
    "Pablo Performance",
  );

  const main = await createMainProject(currentUser, member, secondOwner);
  const shared = await createSharedProject(currentUser, externalOwner);

  console.log("Datos manuales creados.");
  console.log(`Usuario: ${currentUser.email}`);
  console.log(
    `Proyecto OWNER: ${main.project.key} (${main.issues.length} issues, ${main.labels.length} etiquetas)`,
  );
  console.log(`Proyecto MEMBER: ${shared.key} (3 issues)`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
