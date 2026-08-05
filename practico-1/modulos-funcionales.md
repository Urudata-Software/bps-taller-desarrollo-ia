# Catálogo de módulos funcionales — Issue Tracker

## Metadatos

| Campo | Valor |
|---|---|
| Repositorio | `bps-taller-desarrollo-ia` |
| Commit analizado | `0689b84` |
| Fecha de análisis | 2026-08-05 |
| Alcance | Frontend (`frontend/`) + Backend (`backend/`) |
| Estado | Completo sobre código fuente; sin ejecución del sistema |

<!-- MANUAL:START -->
<!-- Notas manuales del equipo (conservar en actualizaciones). -->
<!-- MANUAL:END -->

---

## Propósito del sistema

Sistema web de **seguimiento de issues por proyecto** (issue tracker). Permite registrar usuarios, crear proyectos, gestionar miembros (OWNER/MEMBER), crear y actualizar issues con estado/prioridad/asignado/etiquetas, comentar, ver historial de actividad, buscar de forma global y visualizar un tablero Kanban por proyecto.

## Arquitectura observada

```mermaid
flowchart LR
  Browser[Next.js Frontend] -->|JWT Bearer REST| API[Express API]
  API --> Auth[Auth]
  API --> Projects[Projects]
  API --> Issues[Issues / Labels / Activity]
  API --> Comments[Comments]
  API --> Search[Search]
  Auth --> DB[(SQLite + Prisma)]
  Projects --> DB
  Issues --> DB
  Comments --> DB
  Search --> DB
```

| Capa | Tecnología | Evidencia |
|---|---|---|
| Frontend | Next.js App Router, React 19, Tailwind 4, shadcn/ui | `frontend/package.json`, `frontend/app/` |
| Backend | Node.js, Express 5, Zod, JWT | `backend/src/app.js` |
| Persistencia | Prisma 6 + SQLite | `backend/prisma/schema.prisma` |
| Auth | JWT en `localStorage` (cliente) + `Authorization: Bearer` | `frontend/lib/auth/auth-provider.tsx`, `backend/src/shared/middlewares/auth.js` |
| E2E | Playwright (cobertura mínima) | `automation/tests/` |

## Procesos de negocio principales

1. **Alta y acceso de usuario** — registro/login por email (sin contraseña) → emisión de JWT → restauración de sesión vía `/auth/me`.
2. **Gestión de proyecto** — creación (creador = OWNER) → edición/borrado por OWNER → alta de miembros por email → cambio de rol / baja (con invariante de último OWNER).
3. **Ciclo de vida de issues** — creación en un proyecto → listado/filtros → actualización de estado, prioridad, asignado y etiquetas → borrado individual o masivo (UI) → registro de actividad.
4. **Colaboración** — comentarios en el issue (edición/borrado solo del autor).
5. **Visualización Kanban** — arrastre de cards entre columnas TODO / IN_PROGRESS / DONE → `PATCH` de status.
6. **Descubrimiento** — búsqueda global de proyectos e issues accesibles; panel con métricas agregadas.

```mermaid
flowchart TD
  A[Registro / Login] --> B[JWT]
  B --> C[Crear proyecto + OWNER]
  C --> D[Invitar miembros]
  D --> E[Crear issue]
  E --> F[Actualizar estado / prioridad / labels / assignee]
  F --> G[Activity log]
  E --> H[Comentarios]
  F --> I[Tablero Kanban]
  B --> J[Búsqueda global]
  B --> K[Panel métricas]
```

### Modelo de datos (persistencia)

| Entidad | Rol de negocio |
|---|---|
| `User` | Identidad por email |
| `Project` / `ProjectMember` | Contenedor de trabajo y roles OWNER/MEMBER |
| `Issue` | Unidad de trabajo (status, priority, assignee) |
| `Label` / `IssueLabel` | Clasificación por proyecto |
| `Comment` | Discusión sobre un issue |
| `ActivityLog` | Auditoría de create/update de issues |

Evidencia: `backend/prisma/schema.prisma`.

---

## Índice de módulos

| ID | Módulo | Complejidad | Riesgo QA |
|---|---|---|---|
| AUTH | Autenticación y sesión | Baja | Alto |
| PROJ | Proyectos y membresía | Media | Alto |
| ISSU | Issues (CRUD, filtros, bulk) | Alta | Alto |
| LABL | Etiquetas | Baja–Media | Medio |
| ACTV | Actividad / historial | Baja | Medio |
| BRD | Tablero Kanban | Media | Alto |
| COMM | Comentarios | Baja–Media | Medio |
| SRCH | Búsqueda global | Baja | Medio |
| DASH | Panel (dashboard) y shell | Baja | Bajo |

Los módulos anteriores son **unidades funcionales de punta a punta** (UI + API + datos). Las rutas compartidas (`shared`, OpenAPI, Prisma) se describen al final como infraestructura transversal.

---

## AUTH — Autenticación y sesión

### Nombre del módulo

Autenticación y sesión

### Descripción

Gestiona el alta de usuarios, el inicio de sesión y la sesión autenticada de la aplicación. El backend emite un JWT; el frontend lo persiste en `localStorage` y protege las rutas de `(app)` en el cliente.

### Funcionalidades principales

- Registro con email + `displayName`.
- Login solo con email (sin contraseña).
- Consulta del usuario actual (`GET /auth/me`).
- Restauración de sesión al cargar la app.
- Logout con confirmación en el shell.
- Landing pública con enlaces a login/register.

### Dependencias con otros módulos

| Dirección | Módulo | Relación |
|---|---|---|
| → | Infraestructura JWT / Prisma | Emite y valida tokens; lee/escribe `User` |
| ← | Todos los módulos autenticados | Requieren sesión válida |

### Nivel de complejidad

**Baja** — superficie de API reducida; sin hashing de contraseñas, refresh tokens ni OAuth.

### Riesgo para QA

**Alto**

- Auth passwordless: conocer el email permite obtener token (diseño actual del taller).
- Token en `localStorage` (exposición XSS).
- Protección de rutas solo en cliente (sin `middleware` de Next.js).
- Secret JWT con fallback de desarrollo en backend.

### Evidencia

- Backend: `backend/src/modules/auth/*`, `backend/src/shared/middlewares/auth.js`
- Frontend: `frontend/app/(auth)/login/`, `frontend/app/(auth)/register/`, `frontend/lib/api/auth.ts`, `frontend/lib/auth/auth-provider.tsx`, `frontend/lib/validations/auth.ts`
- APIs: `POST /auth/register`, `POST /auth/login`, `GET /auth/me`

---

## PROJ — Proyectos y membresía

### Nombre del módulo

Proyectos y membresía

### Descripción

Administra el ciclo de vida de los proyectos y sus miembros. El creador queda como OWNER; solo OWNER puede editar/borrar el proyecto y administrar roles. Cualquier miembro del proyecto puede acceder a sus issues (según reglas del módulo ISSU).

### Funcionalidades principales

- Listado de proyectos del usuario autenticado.
- Creación de proyecto (`name`, `key`, `description`).
- Detalle con datos del proyecto, miembros y etiquetas.
- Actualización y eliminación de proyecto (OWNER).
- Alta de miembro por email (puede crear usuario si no existe).
- Cambio de rol OWNER/MEMBER y baja de miembro.
- Invariante: no eliminar ni degradar al último OWNER.
- Validación de `key`: 2–10 caracteres `[A-Z0-9_]`.

### Dependencias con otros módulos

| Dirección | Módulo | Relación |
|---|---|---|
| → | AUTH | Todas las operaciones requieren JWT |
| ← | ISSU, BRD, LABL, COMM, SRCH, DASH | Issues, board, labels y búsqueda operan en el contexto de proyectos/membresía |

### Nivel de complejidad

**Media** — CRUD + reglas de ownership y membresía.

### Riesgo para QA

**Alto**

- Reglas de último OWNER (casos límite y errores 400).
- Diferencia OWNER vs MEMBER en UI y API.
- Invitación por email con auto-creación de usuario.
- Cascadas al borrar proyecto (issues, labels, members).

### Evidencia

- Backend: `backend/src/modules/projects/*`
- Frontend: `frontend/components/projects/*`, `frontend/app/(app)/dashboard/projects/**`, `frontend/lib/api/projects.ts`, `frontend/lib/validations/project.ts`
- APIs: `GET/POST /projects`, `GET/PATCH/DELETE /projects/:projectId`, `POST/PATCH/DELETE .../members`

---

## ISSU — Issues (CRUD, filtros, bulk)

### Nombre del módulo

Issues

### Descripción

Núcleo del producto: gestión de unidades de trabajo dentro de un proyecto. Incluye listado transversal con filtros, creación, edición, borrado, actualización masiva de status/prioridad y enlace con asignados, etiquetas y actividad.

### Funcionalidades principales

- Creación de issue en un proyecto (defaults status `TODO`, priority `MEDIUM`).
- Listado por proyecto y listado global (`GET /issues`) con filtros (q, status, priority, label, project).
- Detalle y actualización de title, description, status, priority, assignee, labels.
- Borrado individual.
- Bulk update de status/priority (`PATCH /issues/bulk`).
- Bulk delete en UI mediante múltiples `DELETE` (no hay endpoint bulk-delete).
- Cambio rápido de status desde el listado.
- Regla: el assignee, si se informa, debe ser miembro del proyecto.
- Enums: status `TODO | IN_PROGRESS | DONE`; priority `LOW | MEDIUM | HIGH`.
- Sin máquina de estados: cualquier transición entre statuses es válida.

### Dependencias con otros módulos

| Dirección | Módulo | Relación |
|---|---|---|
| → | AUTH | Autenticación |
| → | PROJ | Acceso por membresía; catálogo de asignables |
| → | LABL | Asociación `labelIds` |
| → | ACTV | Genera registros CREATED/UPDATED |
| ← | BRD | Actualiza status vía `PATCH /issues/:id` |
| ← | COMM | Comentarios cuelgan del issue |
| ← | SRCH / DASH | Consultan issues para resultados o métricas |

### Nivel de complejidad

**Alta** — filtros, paginación, bulk, validaciones cruzadas, múltiples pantallas.

### Riesgo para QA

**Alto**

- Cualquier miembro con acceso puede editar/borrar issues (no hay distinción OWNER para issues).
- Filtros sincronizados con URL (`searchParams`).
- Bulk update vs bulk delete (patrones distintos).
- Paginación fija (`pageSize` 50) sin navegación completa en listado.
- Alto impacto de regresión: es el módulo más usado.

### Evidencia

- Backend: `backend/src/modules/issues/*`
- Frontend: `frontend/components/issues/issues-list-view.tsx`, `create-issue-form.tsx`, `issue-detail-view.tsx`, `frontend/lib/api/issues.ts`, `frontend/lib/validations/issue.ts`
- Rutas UI: `/dashboard/issues`, `/dashboard/issues/new`, `/dashboard/issues/[issueId]`
- APIs: `POST/GET /projects/:projectId/issues`, `GET /issues`, `GET/PATCH/DELETE /issues/:issueId`, `PATCH /issues/bulk`

---

## LABL — Etiquetas

### Nombre del módulo

Etiquetas (labels)

### Descripción

Clasificación de issues por proyecto. Las etiquetas se crean a nivel proyecto y se asocian/desasocian en el issue mediante `labelIds`.

### Funcionalidades principales

- Crear etiqueta en un proyecto (`name`, `color` opcional); nombre único por proyecto.
- Listado de etiquetas del proyecto (vía detalle de proyecto).
- Asignar/quitar etiquetas en create/update de issue.
- Tarjeta de etiquetas en detalle de issue.
- Filtro por label en el listado de issues.
- No hay UI/API observada de edición o borrado de etiquetas independientes.

### Dependencias con otros módulos

| Dirección | Módulo | Relación |
|---|---|---|
| → | PROJ | Etiqueta pertenece a un proyecto |
| → | AUTH | Autenticación / acceso por membresía |
| ↔ | ISSU | Asociación N:M `IssueLabel` |

### Nivel de complejidad

**Baja–Media** — CRUD parcial; acoplamiento con update de issues.

### Riesgo para QA

**Medio**

- Unicidad de nombre por proyecto.
- Sustitución de labels al enviar `labelIds` (¿reemplazo completo?).
- Labels de otro proyecto / IDs inválidos (manejo de error).
- UI permite crear labels a cualquier miembro (alineado con backend de membresía, no con OWNER-only).

### Evidencia

- Backend: rutas de labels en `backend/src/modules/issues/` (`POST /projects/:projectId/labels`), modelos `Label` / `IssueLabel`
- Frontend: `frontend/components/issues/issue-labels-card.tsx`, formularios de proyecto/issue, `frontend/lib/labels.ts`

---

## ACTV — Actividad / historial

### Nombre del módulo

Actividad de issues

### Descripción

Registro de auditoría de creación y cambios relevantes sobre un issue. Se consulta de forma paginada desde el detalle.

### Funcionalidades principales

- Log `CREATED` al crear un issue.
- Log `UPDATED` al cambiar campos rastreados (status, priority, assignee, etc.).
- Consulta paginada `GET /issues/:issueId/activity`.
- Visualización en el detalle del issue.

### Dependencias con otros módulos

| Dirección | Módulo | Relación |
|---|---|---|
| → | ISSU | Pertenece al issue |
| → | AUTH | Identifica al usuario que generó el evento |
| ← | BRD / operaciones bulk | Pueden generar actualizaciones adicionales |

### Nivel de complejidad

**Baja** — lectura y escritura acoplada a updates de issues.

### Riesgo para QA

**Medio**

- Completitud: qué campos generan activity (incl. labels/bulk).
- Orden y paginación del historial.
- Valores old/new nulos o poco informativos en algunos casos.

### Evidencia

- Modelo: `ActivityLog` en `backend/prisma/schema.prisma`
- Servicio/rutas: `backend/src/modules/issues/*`
- UI: `frontend/components/issues/issue-activity.tsx`

---

## BRD — Tablero Kanban

### Nombre del módulo

Tablero Kanban (por proyecto)

### Descripción

Vista de columnas por estado para un proyecto, con drag-and-drop para cambiar el status del issue. Es una presentación especializada del módulo de issues.

### Funcionalidades principales

- Tablero con columnas TODO / IN_PROGRESS / DONE.
- Drag-and-drop de cards (`@dnd-kit`).
- Actualización optimista de status + rollback ante error.
- Navegación desde el detalle del proyecto.

### Dependencias con otros módulos

| Dirección | Módulo | Relación |
|---|---|---|
| → | PROJ | Contexto y acceso al proyecto |
| → | ISSU | Lista issues del proyecto y actualiza status |
| → | AUTH | Sesión requerida |

### Nivel de complejidad

**Media** — UX de DnD sobre API simple de update.

### Riesgo para QA

**Alto**

- Condiciones de carrera al arrastrar rápido.
- Issues ocultos por `pageSize` (posiblemente 50).
- Accesibilidad teclado/touch (**Pendiente de validación**).
- Consistencia con cambios de status hechos desde el listado/detalle.

### Evidencia

- UI: `frontend/components/issues/project-board-view.tsx`, `frontend/app/(app)/dashboard/projects/[projectId]/board/page.tsx`
- API consumida: `GET /projects/:id`, `GET /projects/:id/issues`, `PATCH /issues/:id`

---

## COMM — Comentarios

### Nombre del módulo

Comentarios

### Descripción

Permite a los miembros del proyecto discutir sobre un issue. Solo el autor puede editar o eliminar sus comentarios.

### Funcionalidades principales

- Crear comentario (body 1–1000 caracteres).
- Listado paginado con “cargar más”.
- Editar / eliminar solo si `user.id === authorId`.
- Integración embebida en el detalle del issue (sin ruta propia).

### Dependencias con otros módulos

| Dirección | Módulo | Relación |
|---|---|---|
| → | ISSU | El comentario pertenece a un issue |
| → | PROJ | Acceso vía membresía del proyecto del issue |
| → | AUTH | Identidad del autor |

### Nivel de complejidad

**Baja–Media**

### Riesgo para QA

**Medio**

- Autorización author-only (403 a no autores).
- Límites de longitud y estados vacíos.
- Paginación / “load more”.
- Otros miembros pueden crear pero no mutar ajenos.

### Evidencia

- Backend: `backend/src/modules/comments/*`
- Frontend: `frontend/components/issues/issue-comments.tsx`, `frontend/lib/api/comments.ts`
- APIs: `GET/POST /issues/:issueId/comments`, `PATCH/DELETE .../comments/:commentId`

---

## SRCH — Búsqueda global

### Nombre del módulo

Búsqueda global

### Descripción

Búsqueda unificada desde el header de la aplicación sobre proyectos e issues a los que el usuario tiene acceso por membresía.

### Funcionalidades principales

- `GET /search?q=` con resultados limitados (hasta 5 proyectos + 5 issues).
- UI con debounce (≥2 caracteres, ~300 ms) y dropdown.
- Navegación al detalle de proyecto o issue.
- `q` vacío/blanco → resultados vacíos.

### Dependencias con otros módulos

| Dirección | Módulo | Relación |
|---|---|---|
| → | AUTH | Requiere sesión |
| → | PROJ / ISSU | Lee proyectos e issues filtrados por membresía |
| ← | Shell (DASH) | Componente montado en el header |

### Nivel de complejidad

**Baja**

### Riesgo para QA

**Medio**

- Sensibilidad a mayúsculas/minúsculas en SQLite (**Pendiente de validación**).
- Límite de resultados y relevancia.
- Debounce, click-outside, teclado en el combobox.
- No busca comentarios.

### Evidencia

- Backend: `backend/src/modules/search/*`
- Frontend: `frontend/components/global-search.tsx`, `frontend/lib/api/search.ts`

---

## DASH — Panel (dashboard) y shell de aplicación

### Nombre del módulo

Panel y shell autenticado

### Descripción

Marco de la aplicación autenticada: layout, navegación lateral, tema, logout y página de métricas resumidas del usuario.

### Funcionalidades principales

- Guard de autenticación en layout `(app)` (redirect a `/login`).
- Sidebar: Panel / Proyectos / Issues.
- Toggle de tema (claro/oscuro/sistema).
- Dashboard con conteos: proyectos, issues totales, IN_PROGRESS, DONE.
- Contenedor del buscador global y del logout.

### Dependencias con otros módulos

| Dirección | Módulo | Relación |
|---|---|---|
| → | AUTH | Gate de sesión y logout |
| → | PROJ / ISSU | Datos agregados del panel |
| → | SRCH | Buscador en header |
| ← | — | Punto de aterrizaje post-login |

### Nivel de complejidad

**Baja**

### Riesgo para QA

**Bajo**

- Métricas son agregados simples (usan `total` de listados).
- Regresión principal: redirecciones de auth y navegación.

### Evidencia

- `frontend/app/(app)/layout.tsx`, `frontend/app/(app)/dashboard/page.tsx`, `frontend/components/app-shell.tsx`
- E2E smoke: `automation/tests/dashboard-authenticated.spec.ts`

---

## Infraestructura transversal (no es un módulo de negocio)

| Pieza | Descripción | Evidencia |
|---|---|---|
| API shell | CORS, morgan, JSON, `/health`, Swagger | `backend/src/app.js` |
| Errores HTTP | Zod → 400, Prisma P2002 → 409, `HttpError` | `backend/src/shared/middlewares/errorHandler.js` |
| Prisma client | Singleton DB | `backend/src/shared/db/prisma.js` |
| Seeds | Datos de demo / manual QA | `backend/prisma/seed.js`, `seed-manual-demo.js` |
| Cliente HTTP FE | `apiRequest` + `ApiError` | `frontend/lib/api/client.ts` |
| UI kit | shadcn/ui + Tailwind | `frontend/components/ui/*` |

---

## Matriz de dependencias entre módulos

```mermaid
flowchart TB
  AUTH[AUTH]
  PROJ[PROJ]
  ISSU[ISSU]
  LABL[LABL]
  ACTV[ACTV]
  BRD[BRD]
  COMM[COMM]
  SRCH[SRCH]
  DASH[DASH]

  AUTH --> PROJ
  AUTH --> ISSU
  AUTH --> COMM
  AUTH --> SRCH
  AUTH --> DASH
  PROJ --> ISSU
  PROJ --> LABL
  PROJ --> BRD
  ISSU --> LABL
  ISSU --> ACTV
  ISSU --> COMM
  ISSU --> BRD
  DASH --> PROJ
  DASH --> ISSU
  DASH --> SRCH
```