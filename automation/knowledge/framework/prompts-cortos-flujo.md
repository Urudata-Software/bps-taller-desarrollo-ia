# Prompts cortos — Flujo Playwright Issue Tracker v1.1

Usar con la skill `flujo-playwright-issue-tracker`. No pegar el procedimiento completo en cada mensaje.

La skill aplica **solo 1 — Preparación del caso de prueba** si pegás un caso crudo (sin plantilla completa y sin pedir Etapas 1–5). No hace falta pedirlo.

Convenciones: ID = `CP-###` (no `TC`); módulo = ID del catálogo  
(`auth` | `projects` | `issues` | `labels` | `activity` | `comments` | `search` | `dashboard` | `board` | `shell`).  
Fuente: `docs/catalogo-modulos-funcionales.md`.

---

## 0. 1 — Preparación del caso de prueba — Caso crudo → plantilla (paso inicial)

Pegar el caso. Opcional (si querés ser explícito):

```
Flujo Playwright v1.1 — 1 — Preparación del caso de prueba.

[PEGAR CASO MANUAL / CP]
```

El agente: plantilla borrador (módulo del catálogo + `CP-###`) + ambigüedades numeradas → **se detiene** (sin explorar ni implementar).

---

## 1. Inicio de caso (Etapas 1–5)

Solo con plantilla de **1 — Preparación del caso de prueba** cerrada:

```
Flujo Playwright v1.1 — Etapas 1 a 5.

Caso:
[PEGAR PLANTILLA COMPLETADA]
```

---

## 2. 2 — Aclaración funcional — Respuesta a ambigüedades (solo si el agente las reportó)

```
2 — Aclaración funcional resuelta. Respuestas:
[RESPUESTAS DE QA MANUAL]

Continuar desde la etapa indicada.
```

---

## 3. 3 — Revisión del plan de automatización — Aprobar e implementar (Etapas 6–7)

```
Automation Map APROBADO PARA IMPLEMENTAR.
Continuar Etapas 6 y 7.
ID: [CP-###]
Módulo: [auth|projects|issues|labels|activity|comments|search|dashboard|board|shell]
```

Al cerrar 6–7 el agente entrega: archivos tocados + resultado de la corrida + comando `npx playwright test …` listo para copiar (QA lo usa en las 3 corridas del cierre).

---

## 4. 3 — Revisión del plan de automatización — Rechazar

```
Automation Map RECHAZADO.
Observaciones:
[LISTA]

Corregir mapa y volver a entregar. No implementar aún.
```

---

## 5. Corrección puntual (sin reiniciar todo el proceso)

```
Corregir solo [descripción] en test [CP-###].
No cambiar alcance ni resultado esperado.
```
