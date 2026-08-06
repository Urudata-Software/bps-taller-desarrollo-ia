# Procedimiento oficial del flujo — Conversión de casos manuales en automatizaciones Playwright

**Versión:** 1.1 (Issue Tracker)  
**Alcance:** Flujo de automatización de Issue Tracker con Playwright y TypeScript.  
**Configuración operativa (comandos):** [configuracion-operativa-playwright.md](./configuracion-operativa-playwright.md)  
**Plantilla por caso:** [plantilla-caso-automatizacion.md](../templates/plantilla-caso-automatizacion.md)  
**Prompts cortos:** [prompts-cortos-flujo.md](./prompts-cortos-flujo.md)  
**Skill:** `flujo-playwright-issue-tracker`

**Convenciones:** identificador de caso = `CP-###` (no usar `TC`).  
**Módulos:** IDs oficiales del catálogo [`docs/catalogo-modulos-funcionales.md`](../../../docs/catalogo-modulos-funcionales.md):  
`auth` | `projects` | `issues` | `labels` | `activity` | `comments` | `search` | `dashboard` | `board` | `shell`.  
No inventar módulos. Si el caso cruza varios, elegir el módulo principal bajo prueba.

---

## 1. Objetivo

Definir un procedimiento único, repetible y controlado para transformar cualquier caso de prueba manual aprobado por QA en una automatización Playwright bajo `automation/`.

Para cada nuevo caso solamente cambian: ID (`CP-###`), objetivo, **módulo (ID del catálogo)**, funcionalidad, precondiciones, datos, recorrido, validaciones y estrategia de datos. El restore de BD antes de cada ejecución es una política fija, no una decisión por caso.

No se deben diseñar instrucciones diferentes por caso ni permitir que el agente improvise el proceso.

---

## 2. Modelo de control: 4 puntos de control (1 condicional)

| # | Punto de control | Momento | Responsable | Obligatorio |
|---|------------------|---------|-------------|-------------|
| **1** | **Preparación del caso de prueba** | Antes de iniciar el agente | QA manual | Sí |
| **2** | **Aclaración funcional** (condicional) | Tras Etapa 1, solo si hay ambigüedades bloqueantes | QA manual | Condicional |
| **3** | **Revisión del plan de automatización** | Tras Etapa 5, antes de implementar | QA Automation | Sí |
| **4** | **Cierre del caso** | Tras Etapas 6–7 | QA Automation | Sí |

### Regla central

> El agente ejecuta consecutivamente las etapas 1 a 5. Solo se detiene por ambigüedad funcional, bloqueo técnico, contradicción con el caso o decisión fuera de alcance.
>
> Al finalizar el Automation Map, entrega y espera **`APROBADO PARA IMPLEMENTAR`**.
>
> Luego ejecuta etapas 6 y 7. Se detiene ante defecto funcional, tope de correcciones o salida de alcance.
>
> La Etapa 8 es la revisión final de QA Automation.

No se requiere confirmación humana entre etapas 1–4 ni entre 6–7, salvo bloqueos.

---

## 3. Roles

**QA manual:** selecciona el caso, completa el **1 — Preparación del caso de prueba** (plantilla + módulo + estrategia de datos), resuelve el **2 — Aclaración funcional** si aplica y garantiza el restore de BD antes de cada ejecución con los seeds/precondiciones requeridos.

**Agente:** interpreta, verifica condiciones técnicas, revisa framework focalizado, explora UI, diseña Automation Map, implementa, ejecuta una corrida y corrige fallos técnicos.

**QA Automation:** hace el **3 — Revisión del plan de automatización**, revisa código, corre 3/3 de estabilidad, ejecuta el **4 — Cierre del caso**.

---

## 4. Herramientas oficiales

- Playwright Test (`@playwright/test`) en `automation/`
- Skill `flujo-playwright-issue-tracker`
- Skill `playwright-cli` (Etapa 4)
- Skill `playwright-best-practices` (Etapa 6)
- Auth compartida: project `setup` → `storage-states/standard.json`

---

## 5. Criterios de entrada (1 — Preparación del caso de prueba)

Mínimo en plantilla: ID (`CP-###`), título, aplicación, **módulo (ID del catálogo)**, funcionalidad, objetivo, precondiciones, datos, **estrategia de datos**, pasos y resultado esperado. Pistas técnicas recomendadas (pueden basarse en la evidencia del catálogo para ese módulo). No preguntar ni comentar sobre limpieza, seeds, post-seed o restore: el restore antes de cada ejecución, con ambos seeds (`prisma:seed` → `prisma:seed:manual`), se asume siempre. Si falta un dato funcional, preguntar por su valor exacto (por ejemplo, nombre del proyecto, título del issue o texto de búsqueda), sin inferirlo desde el seed.

En **1 — Preparación del caso de prueba** / Etapa 1 el agente puede consultar `docs/catalogo-modulos-funcionales.md` (y opcionalmente `docs/modules/<id>.md`) **solo** para asignar el módulo correcto y proponer pistas; no reemplaza la exploración observada ni autoriza analizar todo `frontend/`/`backend/`.

También: ambiente accesible, frontend+backend disponibles, usuario de setup válido, estado de datos definido (restore con ambos seeds).

### Asistencia de 1 — Preparación del caso de prueba por el agente

Ante caso crudo sin plantilla completa y sin pedir `Etapas 1 a 5`:

1. Mapear a la plantilla (módulo = ID del catálogo; ID = `CP-###`).
2. Completar lo inequívoco; no inventar decisiones de negocio ni módulos fuera del catálogo.
3. Listar ambigüedades numeradas.
4. Incluir pistas si hay trazabilidad.
5. **Detenerse.**

No Etapas 1–5, no browser/CLI, no mapa, no código.

---

## 6. Flujo estándar

### Etapa 1 — Normalizar el caso manual

Perspectiva **solo funcional**. Sin selectores, fixtures ni comandos.

Salida: objetivo, módulo, precondiciones, estado esperado después del restore, datos de negocio, acciones, validaciones observables y ambigüedades.

Si hay ambigüedades bloqueantes → **2 — Aclaración funcional**. Si no → Etapa 2.

### Etapa 2 — Confirmar condiciones técnicas

Verificar: ambiente, app en `baseURL`, auth/`storageState`, permisos del usuario de setup, precondiciones del estado base.

Herramientas: smoke del módulo de referencia o setup; ver config operativa.

Salida: `CONDICIONES CONFIRMADAS` o `BLOQUEO TÉCNICO`.

### Etapa 3 — Revisar focalizadamente el framework (y pistas citadas)

Revisar: `playwright.config.ts`, tests del mismo módulo, `src/pages/`, auth setup, convenciones.

Producto: **solo** archivos listados en *Pistas técnicas / UI*.

Salida: infraestructura reutilizable, ubicación del test, archivos a tocar, componentes nuevos mínimos, resumen de pistas.

No analizar todo el repo. No abrir producto no citado. No refactorizar auth salvo que el caso lo exija.

### Etapa 4 — Exploración observada

Desde sesión autenticada (`state-load`). Seguir **Protocolo CLI** de la config operativa (vías A/B/C, budgets, salida mínima).

UI observada prevalece sobre pistas de código. Si la exploración modifica datos, documentarlo y exigir el restore de BD antes de ejecutar el test.

No implementar el test en esta etapa.

### Etapa 5 — Automation Map

Contrato técnico antes de código. Contenido obligatorio:

- Identificación (ID `CP-###`, título, módulo del catálogo, funcionalidad)
- Estado inicial + estrategia de datos
- Recorrido (acción funcional → Playwright → locator → resultado inmediato)
- Reutilización / componentes nuevos
- Validaciones
- Restore de BD entre ejecuciones (política obligatoria: `prisma:seed` → `prisma:seed:manual`)
- Riesgos

**Ubicación:**

- Map: `automation/knowledge/automation-maps/<modulo>/<ID>.md` (`<modulo>` ∈ catálogo)
- Test: `automation/tests/<modulo>/<ID>-<slug-descriptivo>.spec.ts` (`<modulo>` ∈ catálogo)

**Nombres:**

- ID siempre `CP-###` (nunca `TC-###`)
- Archivo: nunca solo `<ID>.spec.ts` — ejemplo: `tests/issues/CP-001-crear-issue-desde-listado-proyecto.spec.ts`
- Carpeta del spec = módulo del catálogo (igual que el Automation Map)
- `test.describe`: `<ID> <Título del caso>` — ejemplo: `CP-001 Crear issue desde el listado del proyecto`
- `test(...)`: comportamiento verificado
- Page Objects en `automation/src/pages/` para el recorrido del caso (skill `playwright-best-practices`); el spec no concentra selectores del flujo

**3 — Revisión del plan de automatización:** entregar mapa y **detenerse** hasta `APROBADO PARA IMPLEMENTAR` / `RECHAZADO` / `BLOQUEADO`.

### Etapa 6 — Implementar

Crear test bajo `tests/<modulo>/`, Page Objects del mapa y solo lo necesario aprobado en el **3 — Revisión del plan de automatización**. Seguir skill `playwright-best-practices` (POM, locators, esperas).

Obligatorio: independencia, auth compartida, nombres descriptivos con `CP-###`, POM del recorrido, validaciones observables, solo archivos necesarios.

Prohibido: `waitForTimeout`, dependencia entre tests, secretos en código, selectores solo por posición, cambiar expected para hacer pasar, arquitectura genérica innecesaria.

Locators preferidos: `getByRole` → `getByLabel` → `getByPlaceholder` → `getByText` estable → `data-testid` → CSS estable.

### Etapa 7 — Ejecutar y corregir

1. Typecheck: **omitir** mientras no exista en el repo (ver config operativa).
2. Agente: **una** corrida `--retries=0 --workers=1`.
3. QA: **3** corridas consecutivas manuales para el **4 — Cierre del caso**.

Antes de cada corrida, QA/el ambiente debe realizar el restore obligatorio de BD para recuperar el estado inicial definido.

Clasificar fallos: test / ambiente / precondición / auth / defecto de producto / expected distinto / flakiness.

Tope: **3 ciclos** de corrección técnica. Defecto funcional → detenerse; el test debe fallar.

**Salida obligatoria al cerrar Etapas 6–7** (mensaje al usuario):

1. Archivos tocados (spec, POM y demás paths del caso).
2. Resultado de la corrida del agente (pass/fail + resumen breve si hubo corrección).
3. Comando listo para copiar, con el path real del spec (ver config operativa — Ejecución individual):

```bash
cd automation
npx playwright test tests/<modulo>/<ID>-<slug-descriptivo>.spec.ts --project=chromium --retries=0 --workers=1
```

QA usa ese mismo comando para las 3 corridas del **4 — Cierre del caso**. No omitirlo.

### Etapa 8 — Cierre del caso (4)

Checklist: corresponde al caso, módulo/alcance, datos, independencia, auth, locators, validaciones, restore entre ejecuciones, sin secretos, 3/3 QA, mapa alineado.

Estados: `APROBADO` | `APROBADO CON OBSERVACIONES` | `RECHAZADO` | `BLOQUEADO`.

---

## 7. Flujo resumido

```
1 — Preparación del caso de prueba — plantilla completa (CP-### + módulo)
  → Etapa 1 → (2 — Aclaración funcional si hace falta)
  → Etapa 2 → Etapa 3 → Etapa 4 → Etapa 5
3 — Revisión del plan de automatización — APROBADO PARA IMPLEMENTAR
  → Etapa 6 → Etapa 7
4 — Cierre del caso — veredicto QA
```

---

## 8. Reglas de control del agente

**Detenerse cuando:** no autentica; ambiente caído; falta precondición; UI contradice el caso; defecto funcional; fuera de alcance; sin validación observable; mapa listo (**3 — Revisión del plan de automatización**); tope de correcciones.

**No debe:** inventar expected; ampliar alcance; analizar todo el repo; commitear `storage-states`/secrets; preguntar o comentar sobre seeds/post-seed/limpieza/restore; inferir valores funcionales desde el seed; inventar ni ejecutar mecanismos de restore no provistos; reimplementar login sin necesidad; ejecutar las 3 corridas de estabilidad en bucle; usar prefijo `TC` en IDs o nombres de archivo.

---

## 9. Política de datos

Este flujo asume un **restore obligatorio de BD antes de cada ejecución**, incluidas las tres corridas consecutivas de QA. Es una precondición fija; el agente no debe preguntar ni comentar si se realizará limpieza, qué seed usar, ni nada sobre post-seed o restore.

El restore ejecuta siempre `prisma:seed` y `prisma:seed:manual`, en ese orden.

Si el caso omite un valor funcional necesario (nombre de proyecto, título de issue, texto de búsqueda, etc.), el agente debe preguntarlo **directamente**. No debe inferir ni limitar esos valores mirando el contenido del seed.

La plantilla y el Automation Map deben declarar explícitamente:

- el estado inicial esperado después del restore,
- qué crea o modifica el test,
- restricciones de unicidad dentro de una ejecución.

No se diseña cleanup por caso. Si la exploración de Etapa 4 modifica datos, debe documentarse y realizarse el restore provisto antes de Etapa 7. Si el restore no está disponible o no recupera las precondiciones declaradas → `BLOQUEO TÉCNICO`.

---

## 10. Criterio de éxito del flujo

Un caso se considera exitoso cuando pasa el **4 — Cierre del caso** con test independiente, mapa alineado, una corrida agente OK y 3/3 QA con estado inicial equivalente.

---

## 11. Instrucción permanente para el agente

Seguir este procedimiento + config operativa + plantilla. Skill: `flujo-playwright-issue-tracker`.

Si **1 — Preparación del caso de prueba** incompleta → solo asistencia de **1 — Preparación del caso de prueba** y detenerse.  
Si Etapa 1 bloquea → **2 — Aclaración funcional**.  
Si Etapa 5 completa → esperar `APROBADO PARA IMPLEMENTAR`.  
Si hay pistas → leerlas en Etapa 3 y planificar Etapa 4.  
UI observada manda.  
IDs = `CP-###`; carpetas de maps = módulo del catálogo (`auth`…`shell`).

---

## 12. Checklist rápido — Automation Map (3 — Revisión del plan de automatización)

- [ ] ID `CP-###` (no `TC`)
- [ ] Módulo = ID del catálogo (ruta del map correcta)
- [ ] Objetivo funcional sin reinterpretar
- [ ] Estado inicial y estrategia de datos explícitos
- [ ] Restore obligatorio de BD previsto antes de cada ejecución
- [ ] Locators estables por paso
- [ ] Validación observable del resultado esperado
- [ ] Auth vía `storageState` (salvo caso de login)
- [ ] Ruta `tests/<modulo>/CP-###-<slug>.spec.ts` y POM del recorrido
- [ ] Alcance de archivos acotado
- [ ] Riesgos documentados
