# Output Specification

## Language Rule

Use the language of the user's request for all human-facing headings, labels, summaries, priorities, manual steps, expected results, and justifications. For Spanish, use `Alta`, `Media`, and `Baja` for priority. Do not translate technical identifiers such as file paths, symbols, class names, methods, endpoints, enum values, configuration keys, database fields, package names, or literal UI labels.

For Spanish requests, use these labels/headings:

- `Priority` -> `Prioridad`
- `Module` -> `Módulo`
- `Functional Summary` -> `Resumen funcional`
- `Preconditions` -> `Precondiciones`
- `Test Data` -> `Datos de prueba`
- `Manual Execution Steps` -> `Pasos de ejecución manual`
- `Expected Result` -> `Resultado esperado`
- `Technical Traceability` -> `Trazabilidad técnica`
- `Frontend Evidence` -> `Evidencia frontend`
- `Backend Evidence` -> `Evidencia backend`
- `Related Methods / Endpoints` -> `Métodos / Endpoints relacionados`
- `Business Rules Detected` -> `Reglas de negocio detectadas`
- `Permissions Detected` -> `Permisos detectados`
- `Validations Detected` -> `Validaciones detectadas`
- `States Detected` -> `Estados detectados`
- `Justification` -> `Justificación`
- `Git Comparison` -> `Comparación Git`
- `Change Analysis Summary` -> `Resumen del análisis del cambio`
- `Regression Test Scope` -> `Alcance de pruebas de regresión`
- `Test Cases for Changed Behavior` -> `Casos de prueba del comportamiento cambiado`
- `Additional Regression Test Cases` -> `Casos adicionales de regresión`

## Markdown Deliverable

Create one Markdown report in the user-requested location. If none is specified, write it in the current workspace.

- Name it `change-test-cases-<branch-or-scope>.md`, using a short lowercase hyphenated name. Use `change-test-cases.md` when no name is available.
- Never overwrite an existing report; append `-2`, `-3`, and so on before `.md` until a free name is found.
- Provide the report path and a concise coverage summary in the completion response.

## Required Report Structure

Write these sections before the cases:

```markdown
# Change-Based Test Report

## Git Comparison

- Current branch: ...
- Base branch/reference: ...
- Merge base: ...
- HEAD: ...
- Uncommitted changes included: Yes/No

## Change Analysis Summary

- Changed files and affected modules: ...
- Behaviors implemented or fixed: ...
- Validations, permissions, states, and business rules affected: ...
- Dependencies and integrations affected: ...

## Regression Test Scope

- List the existing behaviors that require additional regression cases.
- For each behavior, state the changed dependency or impact path and source-code evidence.
```

Then write test cases under these two sections:

```markdown
## Test Cases for Changed Behavior

## Additional Regression Test Cases
```

Use the exact same test case structure in both sections, translated according to the language rule:

```markdown
## TC-001 - Test Case Name

Priority: High

Module: Module Name

### Functional Summary

Brief business description of the behavior being tested.

### Preconditions

Describe the exact independent initial state required. Do not reference another test case.

### Test Data

List values, roles, related entities, states, and boundary data derived from code evidence.

### Manual Execution Steps

1. Log in or enter the discovered user-facing starting point.
2. Navigate using visible application actions.
3. Perform the focused user action with the stated data.
4. Verify the visible outcome.

### Expected Result

Describe the observable result supported by the code.

### Technical Traceability

Frontend Evidence:

* file path and component, route, form, or API client

Backend Evidence:

* file path and controller, service, model, validator, migration, or policy

Related Methods / Endpoints:

* method, endpoint, component, or symbol

Business Rules Detected:

* evidence-based rules

Permissions Detected:

* evidence-based permissions

Validations Detected:

* evidence-based validations

States Detected:

* evidence-based states

### Justification

Explain why the change or impact path requires this case.
```

## Case Rules

- Generate fewer, higher-confidence cases rather than speculative coverage.
- Keep manual execution steps user-facing. Do not include source-code symbols, endpoint paths, internal permissions, validators, or enums unless users can see them.
- Every case must be independent. Do not require another test to create or change data, and do not rely on test execution order, shared session state, or data left by a prior test.
- For operations on existing data, state a precise precondition based on code evidence, or include setup before the focused action in the same case.
- Do not add cleanup, teardown, reset, deletion, or restoration steps after verification. They must not influence the test outcome.
- Separate CRUD operations by default. Add end-to-end cases only when the changed code proves that a meaningful multi-step business process needs coverage.
- Do not assume that every changed line causes functional impact. Report refactors or unknown impact honestly.
- Keep change-to-impact reasoning in `Regression Test Scope`, not inside individual test cases. Cases in the regression section must follow the same format as all other cases.
