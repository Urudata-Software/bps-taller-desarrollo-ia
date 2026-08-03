# Configuración operativa del proyecto — Playwright Issue Tracker

**Propósito:** Comandos y rutas concretas del repositorio.  
**Puede actualizarse** sin modificar el [procedimiento v1.1](./procedimiento-flujo-automatizacion-v1.1.md).

**Raíz del framework:** `automation/`  
**Producto:** Issue Tracker (frontend Next + backend Express)  
**Última revisión:** 2026-08-03

---

## Prerrequisitos

```bash
cd automation
npm install
npx playwright install chromium
```

**Apps bajo prueba (fuera de automation):** frontend y backend deben estar levantados.  
`baseURL` actual: `http://localhost:3000` (hardcode en `playwright.config.ts`).

Seeds de datos (backend, manual según el caso):

```bash
cd backend
npm run prisma:seed
# o demo manual:
npm run prisma:seed:manual
```

No versionar `storage-states/`, reports ni traces.

---

## Typecheck / lint

**Estado actual:** no hay `tsconfig.json` ni scripts `typecheck`/`lint` en `automation/`.

En Etapa 7 el agente **no inventa** typecheck: ejecuta solo el test. Si se agrega typecheck más adelante, documentarlo aquí y activarlo en el procedimiento.

---

## Autenticación (generar / refrescar storageState)

Proyecto `setup` — login UI → `storage-states/standard.json`

```bash
npx playwright test --project=setup
```

También se regenera al correr la suite completa porque `chromium` declara `dependencies: ['setup']`.

**Estado:** `automation/storage-states/standard.json` (gitignored).  
**Cuándo ejecutar:** antes de exploración o tests si la sesión puede estar expirada o no existe el archivo.

**Limitación actual:** email de login hardcodeado en `tests/auth.setup.ts`. No hay multi-rol ni múltiples `storageState`. Si el caso exige otro usuario/rol → **1 — Preparación del caso de prueba** / **2 — Aclaración funcional** / bloqueo o ampliación explícita de auth (fuera del happy path del flujo hasta que exista).

---

## Módulos funcionales oficiales

Fuente: [`docs/catalogo-modulos-funcionales.md`](../../../docs/catalogo-modulos-funcionales.md).  
Usar estos IDs en plantilla, Automation Maps y naming de carpetas. **No inventar** otros.

| ID | Módulo | Riesgo QA (catálogo) | Maps / carpeta |
|----|--------|----------------------|----------------|
| `auth` | Autenticación y usuarios | Alto | `automation-maps/auth/` |
| `projects` | Proyectos y membresías | Alto | `automation-maps/projects/` |
| `issues` | Issues | Alto | `automation-maps/issues/` |
| `labels` | Etiquetas | Medio–Alto | `automation-maps/labels/` |
| `activity` | Historial de actividad | Medio | `automation-maps/activity/` |
| `comments` | Comentarios | Medio | `automation-maps/comments/` |
| `search` | Búsqueda global | Medio | `automation-maps/search/` |
| `dashboard` | Panel / métricas | Medio | `automation-maps/dashboard/` |
| `board` | Tablero Kanban | Alto | `automation-maps/board/` |
| `shell` | Shell, landing y UI compartida | Medio | `automation-maps/shell/` |

Playwright projects (`setup` / `chromium`) **no** equivalen a módulos funcionales. Un solo project `chromium` cubre todos los módulos UI.

---

## Smoke / sanity (condiciones técnicas — Etapa 2)

| Módulo (funcional) | Proyecto Playwright | Spec de referencia |
|--------------------|---------------------|--------------------|
| `dashboard` (sesión autenticada) | `chromium` | `tests/dashboard-authenticated.spec.ts` |

```bash
npx playwright test tests/dashboard-authenticated.spec.ts --project=chromium
```

Suite completa:

```bash
npm test
```

---

## Ejecución individual de un test (Etapa 7)

Parámetros del flujo: `retries=0`, `workers=1`.

```bash
npx playwright test tests/<modulo>/<ID>-<slug-descriptivo>.spec.ts --project=chromium --retries=0 --workers=1
```

**Ejemplo:**

```bash
npx playwright test tests/issues/CP-001-crear-issue-desde-listado-proyecto.spec.ts --project=chromium --retries=0 --workers=1
```

Convención: ID = `CP-###` → `tests/<modulo>/<ID>-<slug>.spec.ts` + `describe`/`test` descriptivos (ver procedimiento v1.1). `<modulo>` = ID del catálogo. No usar solo `<ID>.spec.ts`. No usar prefijo `TC`.

Page Objects: `automation/src/pages/` (POM; skill `playwright-best-practices` en Etapa 6).

Specs legacy en la raíz de `tests/` (`*-authenticated.spec.ts`, etc.) pueden coexistir; **casos nuevos del flujo** van en `tests/<modulo>/`.

**Tres ejecuciones consecutivas (QA, manual — no el agente):**

El agente en Etapa 7 ejecuta el comando **una sola vez**. QA corre el mismo comando tres veces para el **4 — Cierre del caso**. Entre cada corrida, garantizar estado inicial funcionalmente equivalente según la estrategia de datos del Automation Map (**sin restore automático de BD** → cleanup del test, datos únicos o re-seed manual).

---

## Exploración observada (Etapa 4)

**Prerequisito:** sesión autenticada válida (`npx playwright test --project=setup` o smoke).

Opciones según entorno del agente:

1. **Playwright CLI** con skill `playwright-cli` — vía por defecto. Output CLI: `automation/.playwright-cli/` (ver `.playwright/cli.config.json`).
2. **UI Mode:**

```bash
npx playwright test --ui
```

3. **Debug:**

```bash
npx playwright test tests/dashboard-authenticated.spec.ts --project=chromium --debug
```

La exploración debe comenzar **desde la aplicación autenticada**, no desde login, salvo que el caso pruebe explícitamente el login.

### Protocolo CLI (obligatorio)

Objetivo de Etapa 4: **confirmar** lo planificado en Etapa 3 / *Brechas de evidencia*, no descubrir toda la UI a ciegas.

**Flujo Issue Tracker:** **no** hay restauración automática de BD. Crear/guardar datos en exploración solo si el caso lo requiere; preferir datos únicos; documentar residuos; no inventar cleanup complejo en Etapa 4 si la plantilla no lo define.

**Eficiencia sin perder calidad:** el coste alto es *snapshot completo + razonar entre cada acción*. La calidad depende de **locators estables + esperas + expected confirmados**.

#### 0. Elegir vía (obligatorio, antes del plan)

| Vía | Cuándo | Qué hace el agente | Qué NO hace |
|-----|--------|--------------------|-------------|
| **A — Pasos aportados** | QA/usuario pegó secuencia CLI o pasos UI ya validados | Ejecutar la secuencia; `generate-locator` en controles del caso; snapshot solo en expected / brecha | Re-descubrir menús; snapshot tras cada acción |
| **B — Confirmación** | Pistas / page objects / Etapa 3 cubren el flujo; solo brechas puntuales | Solo ítems de la tabla de brechas (típicamente 3–8) | Happy-path completo “por si acaso” |
| **C — Recorrido** | Flujo nuevo, UI incierta o pistas insuficientes | Happy path del caso; snapshots en cambios de pantalla y expected | Explorar fuera del caso; >15 acciones sin documentar bloqueo |

Declarar la vía en una línea al inicio de Etapa 4.

#### 1. Antes de abrir el browser

Plan corto solo de **brechas / expected**:

| # | Qué confirmar | Evidencia esperada | ¿Snapshot? |
|---|---------------|--------------------|------------|
| 1 | … | rótulo / rol / URL / mensaje | sí / no |

Sin plan → no empezar CLI.

#### 2. Arranque fijo

1. Confirmar auth (`npx playwright test --project=setup` o smoke).
2. `playwright-cli open` → `http://localhost:3000` (o ruta del módulo del caso).
3. `playwright-cli state-load` de `storage-states/standard.json`.
4. Verificar home autenticada (URL + un control estable) — **un** snapshot barato.
5. Si falla auth/home → **bloquear**; no reimplementar login ni explorar a tientas.

#### 3. Durante la sesión

1. **Budget de acciones:** máximo ~15. Si se pierde → parar y documentar bloqueo.
2. **Budget de snapshots:** ~5 (A/B) / ~8 (C); no snapshot tras cada acción; default `--depth=4`; archivos solo bajo `automation/.playwright-cli/`.
3. **Razonamiento:** 2–5 acciones seguidas del plan; razonar solo ante fallo, UI inesperada o brecha.
4. **Locators:** preferir locators Playwright conocidos; tras hallar control del caso → `generate-locator … --raw` (no refs `eN`).
5. No implementar el test en esta etapa.

#### 4. Salida mínima (para Etapa 5) — calidad no negociable

1. Vía usada (A/B/C) + URL / pantalla inicial.
2. Tabla: acción → locator Playwright → resultado inmediato.
3. Rótulos observados vs caso.
4. Esperas necesarias.
5. Diferencias vs pistas citadas.
6. Brechas abiertas / residuos de datos creados.

Si falta locator estable o expected no confirmado → no cerrar Etapa 4; ampliar solo ese punto.

---

## Evidencias y diagnóstico

| Artefacto | Ubicación |
|-----------|-----------|
| HTML report | `automation/playwright-report/` → `npx playwright show-report` |
| Test results | `automation/test-results/` |
| Trace | `on-first-retry` en config → abrir desde el report |

```bash
npx playwright show-trace test-results/<carpeta-del-test>/trace.zip
```

---

## Convenciones de rutas

| Artefacto | Ruta |
|-----------|------|
| Tests (flujo) | `automation/tests/<modulo>/` |
| Auth setup | `automation/tests/auth.setup.ts` |
| Page objects | `automation/src/pages/` |
| Config | `automation/playwright.config.ts` |
| Auth state (local, gitignored) | `automation/storage-states/standard.json` |
| CLI output | `automation/.playwright-cli/` |
| Automation Maps | `automation/knowledge/automation-maps/<modulo>/<ID>.md` |
| Procedimiento | `automation/knowledge/framework/procedimiento-flujo-automatizacion-v1.1.md` |
| Plantilla por caso | `automation/knowledge/templates/plantilla-caso-automatizacion.md` |
| Catálogo de módulos | `docs/catalogo-modulos-funcionales.md` |
| Índice módulos | `docs/module-index.json` |
| Detalle por módulo | `docs/modules/<id>.md` |

`<modulo>` = ID del catálogo (`auth`, `projects`, `issues`, `labels`, `activity`, `comments`, `search`, `dashboard`, `board`, `shell`). Crear la carpeta del map solo si hace falta.

---

## Proyectos Playwright disponibles

| Proyecto | Uso |
|----------|-----|
| `setup` | Login y generación de `storageState` |
| `chromium` | Tests UI con sesión (`dependencies: ['setup']`) |

Seleccionar `--project=chromium` para casos autenticados. No hay projects API / firefox / webkit en el flujo actual.

---

## Pistas técnicas de producto (referencia)

Solo leer en Etapa 3 los paths **citados en la plantilla del caso** (o evidencia del catálogo para ese módulo). Ejemplos por módulo:

| Módulo | Evidencia típica (catálogo) |
|--------|-----------------------------|
| `auth` | `frontend/app/(auth)/login`, `frontend/app/(auth)/register`, `frontend/lib/auth/auth-provider.tsx`, `frontend/lib/api/auth.ts`, `backend/src/modules/auth` |
| `projects` | `frontend/components/projects/*`, `frontend/lib/api/projects.ts`, `backend/src/modules/projects` |
| `issues` | `frontend/components/issues/*`, `frontend/lib/api/issues.ts`, `backend/src/modules/issues` |
| `labels` | `project-labels-card.tsx`, `issue-labels-card.tsx`, Prisma `Label`/`IssueLabel` |
| `activity` | `issue-activity.tsx`, `issues.service.js` activity |
| `comments` | `issue-comments.tsx`, `backend/src/modules/comments`, `frontend/lib/api/comments.ts` |
| `search` | `global-search.tsx`, `backend/src/modules/search`, `frontend/lib/api/search.ts` |
| `dashboard` | `frontend/app/(app)/dashboard/page.tsx` |
| `board` | `project-board-view.tsx`, `…/projects/[projectId]/board/page.tsx` |
| `shell` | `app-shell.tsx`, `frontend/app/page.tsx`, `frontend/lib/api/client.ts` |

También útiles: `backend/prisma/seed.js`, `backend/prisma/seed-manual-demo.js`, `frontend/.env.example`.

---

## Notas de seguridad

- `storage-states/standard.json` contiene sesión — no versionar, no loguear, no publicar.
- No commitear secrets ni `.env*`.
- Tratar `test-results/` y `playwright-report/` con cuidado (pueden contener UI sensible).

---

## Huecos conocidos (no inventar soluciones en silencio)

| Hueco | Impacto en el flujo |
|-------|----------------------|
| Sin typecheck/lint | Etapa 7 omite typecheck |
| Auth email fijo / un solo storageState | Casos multi-rol → bloqueo o ampliación explícita |
| Sin restore BD | Estrategia de datos + cleanup obligatorios |
| `baseURL` hardcode | Ambiente ≠ localhost:3000 → ajuste documentado / bloqueo |
| Framework aún sin fixtures multi-rol | POM por caso/módulo; no inventar capas genéricas fuera del mapa |

---

## Historial de cambios

| Fecha | Cambio |
|-------|--------|
| 2026-08-03 | Specs del flujo en `tests/<modulo>/`; POM obligatorio del recorrido (best practices) |
| 2026-08-03 | Módulos alineados a `docs/catalogo-modulos-funcionales.md` |
| 2026-08-03 | Creación inicial adaptada al brief Issue Tracker / `automation/` |
