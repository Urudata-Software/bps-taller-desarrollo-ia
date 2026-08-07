# Output Specification

Use this specification when generating manual QA bug reports from a tester's free-form defect description and source-code analysis.

## Output Goal

Start with a functional bug report that any developer can understand without reading the code. After the functional report, add separate technical support sections for QA Leads and developers.

Do not mix internal implementation details into the functional report. Keep file paths, class names, method names, endpoint paths, enum names, permission keys, validator names, database fields, and code symbols only in `Análisis técnico (IA)`, `Posible causa`, `Impacto potencial`, or `Incertidumbres`.

## Language Rule

Use the language of the user's request for all human-facing content. For Spanish requests, use the exact section headings defined below, including:

- `Análisis técnico (IA)`
- `Posible causa`
- `Impacto potencial`
- `Incertidumbres`

Do not translate technical identifiers such as file paths, class names, method names, endpoint names, enum values, configuration keys, database fields, package names, or literal UI labels when the analyzed source only provides them in another language.

## Report Format Decision

Choose exactly one functional report format.

Use `Reporte corto` when the defect is limited to:

- Visual issues.
- Text inconsistencies.
- Icons.
- Colors.
- Responsive behavior.
- Alignments.
- Labels.
- Nomenclature.
- Minor UI issues.

Use `Reporte largo` when the defect involves:

- Business rules.
- Processes or workflows.
- Validations.
- Permissions.
- Integrations.
- Functional errors.
- States.
- Calculations.
- Navigation.
- Persistence or data integrity.
- API behavior.

If the classification is uncertain, choose `Reporte largo` unless the defect is clearly cosmetic.

## Functional Report: Short Format

Use this structure for minor UI defects:

```markdown
# [Título]

## Descripción

[Brief description of the issue in user-facing language.]

## Problemas identificados

* [Observed UI problem.]
* [Additional observed problem, if supported by the tester description or visible code evidence.]

## Comportamiento actual

[What currently happens.]

## Comportamiento esperado

[What should happen from a user-facing perspective. If code does not prove the expected behavior, state the expectation as a QA/product expectation rather than a confirmed system rule.]
```

Rules:

- Do not include severity or priority in short reports unless the user explicitly asks for them.
- Do not include file paths, components, endpoints, or method names.
- Do not invent exact browser sizes, labels, colors, or expected text unless the tester supplied them or the code provides evidence.

## Functional Report: Long Format

Use this structure for functional, process, validation, permission, integration, state, calculation, navigation, API, or data-impact defects:

```markdown
# [Título]

## Descripción

[Business-readable summary of the defect.]

## Pasos para reproducir

1. [Known or code-supported step.]
2. [Known or code-supported step.]
3. [Action that triggers the issue.]

## Resultado actual

[Observed result from the tester description.]

## Resultado esperado

[Expected result from code evidence, business rule evidence, or a clearly stated QA expectation. Do not invent a rule.]

## Severidad

[Crítica | Alta | Media | Baja]

## Prioridad

[Alta | Media | Baja]
```

Rules:

- If complete reproduction steps are not available, write only known or code-supported steps and explicitly say what is missing.
- Severity reflects user/business impact, data integrity, security, workflow blockage, and workaround availability.
- Priority reflects urgency for the team, regression risk, affected scope, release sensitivity, and business criticality.
- Do not include internal technical names in this functional report.

## Required Sections After the Functional Report

Always add these sections after the functional report, separated visually from it.

```markdown
---

## Análisis técnico (IA)

...

## Posible causa

...

## Impacto potencial

...

## Incertidumbres

...
```

## Análisis técnico (IA)

This section is not part of the functional bug report. It exists only to help QA Leads and developers.

Include only evidence found in the analyzed code. Do not include speculation, likely causes, or unsupported behavior here.

Use this structure:

```markdown
## Análisis técnico (IA)

### Frontend involucrado

* `[path]` - [component/page/route/symbol and evidence].
* `No identificado en el código analizado` when no frontend evidence was found.

### Backend involucrado

* `[path]` - [controller/service/repository/model/validator/symbol and evidence].
* `No identificado en el código analizado` when no backend evidence was found.

### Endpoints / integraciones

* `[HTTP method] [path]` - [file/method/client and evidence].
* `No identificado en el código analizado` when no endpoint or integration evidence was found.

### Validaciones, permisos y estados relacionados

* `[path]` - [validation, permission, role, guard, state, enum, disabled condition, or configuration evidence].
* `No identificado en el código analizado` when no related evidence was found.

### Archivos o módulos posiblemente involucrados

* `[path]` - [why this file/module is related, based on evidence].
```

Rules:

- Every bullet must point to a file, method, component, endpoint, validation, permission, state, or configuration found in the repository.
- Use line numbers when practical.
- Use `posiblemente involucrado` only for files connected by evidence, not by guesswork.
- Keep all cause analysis out of this section.

## Posible causa

Add a possible cause only when source-code evidence supports a plausible hypothesis.

Use this structure when there is enough evidence:

```markdown
## Posible causa

Hipótesis:

[State the possible cause as an unconfirmed hypothesis.]

Confianza:

[Alta | Media | Baja]

Evidencia:

* `[path]` - [evidence supporting the hypothesis].

Límites de la hipótesis:

[What is not proven or what still needs confirmation.]
```

Use this exact sentence when there is not enough evidence:

```markdown
## Posible causa

No se encontró evidencia suficiente en el código analizado para proponer una hipótesis.
```

Confidence guidance:

- `Alta`: frontend/backend path and relevant rule or state are clearly connected, but root cause is still not confirmed by runtime debugging.
- `Media`: multiple code signals point to a plausible issue, but at least one link in the flow is missing or indirect.
- `Baja`: there is weak but relevant evidence; the hypothesis is useful for investigation but should be treated cautiously.

Never write that the possible cause is the real cause.

## Impacto potencial

Include impact only when inferable from code evidence. Mention affected modules, related integrations, related processes, and regression suggestions.

Use this structure:

```markdown
## Impacto potencial

Módulos o pantallas que podrían verse afectados:

* [Module/screen/process inferred from code evidence.]

Integraciones relacionadas:

* [Integration inferred from code evidence, or `No identificadas en el código analizado`.]

Procesos relacionados:

* [Related business process inferred from code evidence.]

Se recomienda volver a probar:

* [Regression case suggested by code evidence.]
```

If impact cannot be inferred, write:

```markdown
## Impacto potencial

No se identificó evidencia suficiente en el código analizado para inferir impacto potencial adicional.
```

## Incertidumbres

Always include this section.

List missing or incomplete information, such as:

- Reproduction steps not provided by the tester.
- Role or permissions not specified.
- Environment, device, browser, or viewport not specified.
- Test data dependencies not identified.
- Expected behavior not confirmed by code or business rules.
- Frontend/backend mapping not found.
- Runtime behavior that requires execution, logs, network traces, screenshots, or database state.

Use this structure:

```markdown
## Incertidumbres

* [Uncertainty or missing evidence.]
```

If no uncertainty remains after analysis, write:

```markdown
## Incertidumbres

No se identificaron incertidumbres relevantes a partir del código analizado.
```

## Traceability Rules

Every technical statement must be justified with code evidence:

- Files.
- Methods.
- Components.
- Endpoints.
- Services.
- Repositories.
- Models.
- Validations.
- Permissions.
- States.
- Configuration.

Never invent files, endpoints, rules, permissions, modules, integrations, or behavior. If evidence is missing, say so explicitly.

## Final Checklist

Before responding, verify:

- The answer begins with the functional report.
- The short or long format was selected correctly.
- The functional report is understandable without technical implementation details.
- Technical names appear only after `Análisis técnico (IA)`.
- `Análisis técnico (IA)` contains evidence, not speculation.
- `Posible causa` is either an explicit hypothesis with confidence or the required insufficient-evidence sentence.
- `Impacto potencial` is evidence-based or explicitly says impact could not be inferred.
- `Incertidumbres` is present.
- Every technical assertion has traceability to the code.
