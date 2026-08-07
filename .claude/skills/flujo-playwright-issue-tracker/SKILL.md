---
name: flujo-playwright-issue-tracker
description: >-
  Flujo Issue Tracker Playwright: 1 — Preparación del caso de prueba (revisar caso manual → plantilla → ambigüedades)
  y Etapas 1-8 / Automation Map. Usar al pegar un CP/caso de prueba, plantilla,
  "1 — Preparación del caso de prueba", "Etapas 1 a 5", automatizar caso, o conversión manual → Playwright
  en automation/. Si el mensaje es un caso crudo sin plantilla completa ni
  "Etapas 1 a 5", ejecutar solo 1 — Preparación del caso de prueba y detenerse.
---

# Flujo Playwright Issue Tracker v1.1

Leer y seguir estrictamente:
- `automation/knowledge/framework/procedimiento-flujo-automatizacion-v1.1.md`
- `automation/knowledge/framework/configuracion-operativa-playwright.md`
- Plantilla: `automation/knowledge/templates/plantilla-caso-automatizacion.md`

## Paso inicial: 1 — Preparación del caso de prueba primero

Si el usuario pega un **caso manual / CP** y **no** trae plantilla 1 — Preparación del caso de prueba completa ni pide explícitamente `Etapas 1 a 5` / `APROBADO PARA IMPLEMENTAR` / Etapas 6–7:

1. Mapear el caso a la plantilla (incluir *Pistas técnicas / UI* si el caso trae trazabilidad).
2. Rellenar lo inequívoco; marcar `[PENDIENTE]` o listar preguntas donde falte una decisión funcional (control ambiguo, rol/usuario, nombres y valores exactos de los datos, etc.). Si falta un dato funcional, preguntar **directamente** por el valor (p. ej. **“¿Cómo se debe llamar el proyecto?”**, **“¿Qué título debe tener el issue?”**, **“¿Qué texto exacto se usa para buscar?”**). **Asumir siempre** restore obligatorio antes de cada ejecución, con `prisma:seed` + `prisma:seed:manual` en ese orden. **Nunca preguntar ni comentar** sobre seeds, post-seed, limpieza o restore. No inferir ni limitar los datos del caso mirando el contenido del seed.
3. Entregar: borrador de plantilla + lista numerada de ambigüedades / decisiones 1 — Preparación del caso de prueba.
4. **DETENERSE.** No Etapa 1–5, no browser/CLI, no Automation Map, no implementar.

Solo avanzar a Etapas 1–5 cuando:
- el usuario pegue plantilla completa + `Flujo Playwright v1.1 — Etapas 1 a 5`, o
- confirme 1 — Preparación del caso de prueba cerrado (decisiones resueltas + plantilla lista) y pida continuar.

## Alcance

Usar **solo** estos IDs (kebab del catálogo):  
`auth` | `projects` | `issues` | `labels` | `activity` | `comments` | `search` | `dashboard` | `board` | `shell`

- `automation/tests/<modulo>/` (specs flujo por módulo del catálogo; `*.setup.ts` en `tests/` solo si el caso lo exige)
- `automation/src/pages/` (Page Objects del recorrido; skill `playwright-best-practices` en Etapa 6)
- `automation/knowledge/` (framework, templates, automation-maps del caso)
- `automation/playwright.config.ts` / `automation/package.json` solo si el Automation Map aprobado lo requiere
- **Archivos de producto citados explícitamente** en *Pistas técnicas / UI* de la plantilla (solo esos paths)

No usar: análisis global de `frontend/` o `backend/`, migraciones Prisma, `*.db`, secrets/`.env*`, commits de `storage-states/` / reports / traces.

## Flujo post–1 — Preparación del caso de prueba

Etapas 1-5 → Automation Map en `automation/knowledge/automation-maps/<modulo>/<ID>.md` → DETENER hasta `APROBADO PARA IMPLEMENTAR` → Etapas 6-7 → revisión final.

Nombres de test (obligatorio): archivo `<ID>-<slug-descriptivo>.spec.ts` (ID = `CP-###`), `describe` = título del caso, `test` = comportamiento verificado. Nunca solo `<ID>.spec.ts`. Ver procedimiento v1.1.

### Etapa 6 — Implementar (POM obligatorio)

Antes de escribir código de test o page objects:

1. **Leer y seguir** la skill `playwright-best-practices` (en este repo: `.agents/skills/playwright-best-practices/SKILL.md` y, como mínimo, `core/page-object-model.md` + `core/test-suite-structure.md`).
2. Implementar el recorrido del Automation Map con **Page Objects** en `automation/src/pages/`; el spec en `tests/<modulo>/` solo orquesta POM + asserts.
3. Locators preferidos de la skill: `getByRole` → `getByLabel` → `getByPlaceholder` → `getByText` estable → `data-testid` → CSS estable.
4. No inventar arquitectura genérica fuera del mapa; sí encapsular selectores/acciones del caso en POM (no dejar el flujo con selectores inline en el spec).

Etapa 7: **una** corrida del test (`retries=0`, `workers=1`). No hay typecheck en el repo aún — no inventarlo. Las **3 corridas consecutivas** de estabilidad las hace QA manualmente; el agente no las ejecuta en bucle.

**Salida obligatoria al cerrar Etapas 6–7** (mensaje al usuario, en este orden):

1. **Archivos tocados** (spec, POM y cualquier otro path del caso).
2. **Resultado de la corrida** del agente (pass/fail + resumen breve si falló y se corrigió).
3. **Comando listo para copiar** (desde `automation/`), con el path real del spec:

```bash
cd automation
npx playwright test tests/<modulo>/<ID>-<slug-descriptivo>.spec.ts --project=chromium --retries=0 --workers=1
```

Ese comando es el que QA usa para las 3 corridas del **4 — Cierre del caso**. No omitirlo.

Etapas 3–4 con pistas: leer archivos citados en Etapa 3; planificar CLI; UI observada prevalece; no implementar en Etapa 4.

Sesión: `storageState` vía project `setup` → `storage-states/standard.json`; no reimplementar login salvo que el caso lo exija.

**Browsers:** no ejecutar `npx playwright install chromium` preventivamente ni en cada corrida; asumir Chromium de Playwright ya instalado. Solo instalar si falla por browser missing. No usar Chrome/Edge del sistema.

**Datos:** asumir **restore obligatorio de BD antes de cada ejecución**, con ambos seeds (`prisma:seed` → `prisma:seed:manual`). No preguntar ni comentar sobre limpieza, seeds, post-seed o restore; no diseñar cleanup por caso; no inferir valores funcionales desde el seed. La estrategia de datos declara únicamente el estado inicial y los datos creados durante la corrida. Si falta un nombre o valor de negocio, preguntarlo directamente. Si Etapa 4 modifica datos, exigir restore antes de Etapa 7.

Parar si: ambigüedad funcional, bloqueo técnico, contradicción con el caso, defecto del producto, o salir del alcance.
No inventar expected, no ampliar alcance, no analizar todo el repo.

## Etapa 4 — Protocolo CLI (obligatorio)

Seguir **Protocolo CLI** en `configuracion-operativa-playwright.md`. Resumen de eficiencia:

1. **Elegir vía y declararla:** **A** (pasos aportados por QA) → ejecutar + locators, sin re-descubrir; **B** (confirmación) → solo brechas 3–8; **C** (recorrido) → solo si UI nueva/incierta. Preferir A/B.
2. **Antes:** plan de *brechas/expected* (no cada click). Sin plan → no abrir CLI.
3. **Arranque:** auth OK → `open` → `state-load` → un snapshot barato de home autenticada. Si falla → bloquear; no rehacer login.
4. **Durante:** máx. ~15 acciones; **máx. ~5 snapshots** (A/B) / ~8 (C); **no** snapshot tras cada acción; default `--depth=4` o panel; razonar solo ante fallo/UI inesperada/brecha; ejecutar 2–5 acciones seguidas del plan. `generate-locator` (no refs `eN`) solo para controles del mapa. Snapshots con archivo solo bajo `automation/.playwright-cli/`.
5. **Calidad no negociable en la salida:** tabla acción→locator→resultado, rótulos, esperas, diferencias vs pistas. Sin dumps CLI. Si falta locator o expected → ampliar solo ese punto.
6. **Datos:** asumir restore obligatorio de BD antes de cada ejecución (`prisma:seed` → `prisma:seed:manual`). No preguntar ni comentar sobre cleanup, seeds, post-seed o restore; no inventar mecanismos de restore; no inferir nombres u opciones desde el seed. Si falta un valor funcional, preguntarlo directamente. Si la exploración modifica datos, documentarlo y exigir el restore antes de ejecutar el test.
7. No implementar el test en Etapa 4.
