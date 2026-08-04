# Output Specification

Use this specification when generating manual test cases from source-code analysis.

## Output Goal

Separate manual QA execution instructions from technical traceability information.

Manual-facing sections must be understandable by a QA analyst who has not read the code. Do not include class names, method names, endpoint paths, enum names, permission keys, validator names, database fields, or internal implementation details inside manual execution steps unless those names are visible to the user in the application.

Keep all source-code evidence and implementation details inside `Technical Traceability`, `Justification`, or `Evidence Gaps`.

## Markdown Deliverable

Create the complete analysis and all generated test cases in a Markdown (`.md`) file.

- Write the file to the location requested by the user.
- If the user does not specify a location, write it in the current workspace.
- Name it `manual-test-cases-<scope>.md`, where `<scope>` is a short lowercase hyphenated description of the analyzed module or flow. Use `manual-test-cases.md` when no scope can be determined.
- Never overwrite an existing report. Add `-2`, `-3`, and so on before `.md` until the name is available.
- Include the required pre-case analysis before the first test case in the same file.
- In the completion response, provide the path to the generated Markdown file and a concise summary of its coverage.

## Language Rule

Use the language of the user's request for all human-facing text, headings, labels, priorities, summaries, steps, expected results, justifications, and evidence gap descriptions.

For Spanish requests, write the test case structure in Spanish and use Spanish priority values: `Alta`, `Media`, or `Baja`.

For English requests, write priority values as `High`, `Medium`, or `Low`.

Do not translate technical identifiers such as file paths, class names, method names, endpoint names, enum values, configuration keys, database fields, code symbols, package names, or literal UI labels when the analyzed source only provides them in another language.

For Spanish requests, use these labels/headings:

- `Priority` -> `Prioridad`
- `Module` -> `Modulo`
- `Functional Summary` -> `Resumen funcional`
- `Preconditions` -> `Precondiciones`
- `Test Data` -> `Datos de prueba`
- `Manual Execution Steps` -> `Pasos de ejecucion manual`
- `Expected Result` -> `Resultado esperado`
- `Technical Traceability` -> `Trazabilidad tecnica`
- `Frontend Evidence` -> `Evidencia frontend`
- `Backend Evidence` -> `Evidencia backend`
- `Related Methods / Endpoints` -> `Metodos / Endpoints relacionados`
- `Business Rules Detected` -> `Reglas de negocio detectadas`
- `Permissions Detected` -> `Permisos detectados`
- `Validations Detected` -> `Validaciones detectadas`
- `States Detected` -> `Estados detectados`
- `Justification` -> `Justificacion`
- `Evidence Gaps` -> `Brechas de evidencia`

## Required Pre-Case Analysis

Before generating any cases, analyze and briefly report:

- Frontend code analyzed.
- Backend code analyzed.
- Functionalities identified.
- Business rules identified.
- Dependencies between entities.
- Validations identified across frontend, backend, database, enumerations, domain rules, and services.
- Permissions identified.
- Navigation flows identified.
- Complete business processes identified.
- Traceability approach used to connect cases to source-code evidence.

Do not start writing `TC-001` until this analysis is complete.

## Required Case Format

Write the output in Markdown. Write each case as its own section. Use stable IDs such as `TC-001`, `TC-002`, and so on.

Each test case must use this structure, translated according to the language rule:

```markdown
## TC-001 - Test Case Name

Priority: High

Module: Module Name

### Functional Summary

Brief business description of the scenario.

### Preconditions

...

### Test Data

...

### Manual Execution Steps

1. Login to the application.
2. Navigate through the menu.
3. Open the feature.
4. Enter the data.
5. Save.
6. Verify the outcome.

### Expected Result

...

### Technical Traceability

Frontend Evidence:

* file path
* component

Backend Evidence:

* controller
* service
* model

Related Methods / Endpoints:

* endpoint
* method

Business Rules Detected:

* rule 1
* rule 2

Permissions Detected:

* permission 1

Validations Detected:

* validation 1

States Detected:

* state 1

### Justification

Explain why this test case exists based on the code.

### Evidence Gaps

List any uncertainty or missing evidence.
```

Every test case must include:

- **ID** in the heading.
- **Test case name** in the heading.
- **Priority** translated to the user's language. For English: High, Medium, or Low. For Spanish: Alta, Media, or Baja. Base it on user impact, business criticality, permission/security risk, data integrity risk, and regression risk found in code.
- **Module**.
- **Functional Summary**.
- **Preconditions**.
- **Test Data**.
- **Manual Execution Steps**.
- **Expected Result**.
- **Technical Traceability** with frontend evidence, backend evidence, related methods/endpoints, business rules, permissions, validations, and states.
- **Justification**.
- **Evidence Gaps**. Write `None identified from the analyzed code` only when there is no uncertainty.

## Manual Execution Rules

Manual execution steps must describe the full executable user path. Do not write abstract steps such as "Verify creation", "Open form", "Edit user", or "Validate permissions".

Manual execution steps should include:

1. How to enter the system or test surface.
2. Which visible menu, route, page, tab, table row, button, dialog, or user-facing action to use.
3. Which visible fields to complete and with what values.
4. Which visible options, checkboxes, toggles, files, or related entities to select.
5. Which visible button or command to execute.
6. Which confirmation, toast, validation message, table row, redirect, status, or persisted value to verify.
7. The visible outcome that proves the behavior under test.

Do not include internal implementation details in manual execution steps unless they are visible in the UI or test surface. Keep technical evidence out of the execution path.

Do not add cleanup, teardown, reset, deletion, or restoration steps to a test case. A case must verify one focused behavior, and its pass/fail result must not depend on an action performed after that verification. Treat test-environment maintenance as separate from the test case.

If navigation evidence is partial:

- Use the discovered route path only when a menu link is not present.
- Mark the missing menu evidence in `Evidence Gaps`.
- Do not invent menu names.

## Technical Traceability Rules

Preserve traceability for every case, but keep it isolated in `Technical Traceability`.

Include:

- **Frontend Evidence**: route, page, component, form, API-client, guard, or state-management files used as evidence, or `Not identified in the analyzed code`.
- **Backend Evidence**: controller, route, service, repository, model, validator, policy, migration, enum, config, job, or integration files used as evidence, or `Not identified in the analyzed code`.
- **Related Methods / Endpoints**: methods, endpoint paths, HTTP methods, component names, service methods, model fields, or symbols exercised by the case.
- **Business Rules Detected**: domain rules, calculations, lifecycle rules, dependency rules, side effects, duplicate checks, approval rules, or invariants.
- **Permissions Detected**: roles, permissions, guards, policies, middleware, feature flags, or conditional rendering involved.
- **Validations Detected**: frontend, backend, database, enum, service, and domain validations relevant to the case.
- **States Detected**: statuses, enum values, lifecycle states, enabled/disabled flags, empty/loading/error states, or state transitions relevant to the case.

Use path and line evidence when practical. Explain what behavior was inferred from each source in concise terms.

## Test Data Rules

Derive test data from code evidence:

- Required fields from validators, DTOs, schemas, database constraints, or form rules.
- Valid enum/status values from frontend/backend enums or select options.
- Boundary values from min/max length, numeric ranges, date rules, state machines, pagination limits, or validation constants.
- Roles and permissions from guards, policies, middleware, role checks, or conditional rendering.

Identify implicit validations beyond the visible interface:

- Frontend validations from form schemas, attributes, disabled buttons, conditional fields, masks, route guards, and component state.
- Backend validations from DTOs, request validators, services, policies, middleware, and domain methods.
- Database validations from migrations, schema definitions, nullability, unique indexes, foreign keys, check constraints, defaults, and cascading behavior.
- Enumeration validations from frontend or backend enum values, select options, state machines, and status checks.
- Service and domain validations from calculations, invariants, lifecycle rules, side effects, duplicate checks, dependency checks, and external integration handling.

Do not limit validation cases to messages rendered in the UI. If a validation exists only in backend, database, enum, service, or domain code, generate a case only when there is a credible executable path to trigger it. Describe the manual path in `Manual Execution Steps` and keep the validation evidence in `Technical Traceability`.

For dependencies:

- If a prerequisite entity can be created through an analyzed UI or endpoint, include detailed setup steps in `Preconditions` or `Manual Execution Steps`.
- If creation is not present in the analyzed scope, list it as a precondition and cite the dependency evidence in `Technical Traceability`.
- Never write "A valid record exists" without explaining what data is valid and how that was inferred.

## Test Independence Rules

Every test case must be independently executable. Do not make a test case depend on another test case's execution, result, created data, modified data, or cleanup.

- Never use a prior case ID, for example `TC-001`, as a precondition or step.
- For edit, delete, deactivate, reactivate, approval, or other actions on an existing entity, state the required initial entity and its relevant attributes in `Preconditions`, based on code evidence.
- When the analyzed application exposes a credible setup path and including it keeps the case focused, create the prerequisite entity within that same case before exercising the target operation.
- When the setup path is outside the analyzed scope or would obscure the purpose of the case, use a precise precondition instead. Describe the required state, ownership, status, relationships, and permissions; do not merely say that an item exists.
- Do not rely on test execution order, shared session state, durable data left by another case, or cleanup performed by another case.
- Do not add cleanup or teardown to make cases independent. Independence comes from explicit preconditions or setup inside the same case, never from restoring data after verification.

## Coverage Selection

Generate fewer cases with stronger traceability. Include case types only when supported by evidence:

- **Positive**: main successful path with all required data.
- **Negative**: backend or frontend rejects invalid action, invalid state, missing dependency, or failed condition.
- **Validation**: required fields, formats, ranges, uniqueness, enum constraints, and cross-field rules.
- **Permissions**: authorized vs unauthorized roles, hidden UI actions, blocked endpoints, or policy failures.
- **Edge**: boundary values, empty states, max/min values, state transitions, concurrency indicators, or null/optional data.
- **Regression**: high-risk existing behavior implied by integrations, side effects, state transitions, calculations, or prior data integrity constraints.
- **End-to-end**: complete business process across multiple screens/endpoints.
- **Business rule**: domain-specific invariant, calculation, approval rule, lifecycle rule, or dependency rule.

## CRUD Case Design

Generate separate, independent cases for each supported CRUD operation by default:

- Create.
- View or search, when evidenced in code.
- Edit.
- Deactivate or reactivate, when those are separate supported actions.
- Delete.

Do not combine multiple CRUD operations in one case merely because they act on the same entity. Each focused case must verify one primary operation or rule and declare its own data and preconditions.

Generate a multi-operation end-to-end case only when analyzed code evidences a business process that requires the sequence, such as meaningful state transitions, approval or closure flows, cross-feature dependencies, calculations, notifications, integrations, or other side effects. State the specific process evidence in `Business Rules Detected` and `Justification`.

## Complete Business Process Rules

Identify processes as groups of related functions that form a business lifecycle, for example:

- Create an entity.
- Edit it.
- Deactivate or disable it.
- Reactivate or enable it.
- Delete it or mark it as removed.

Also consider approval, rejection, assignment, submission, closure, reopening, import, export, synchronization, and notification flows when present in code.

When operations belong to the same business process:

- Generate focused cases for high-risk individual rules when needed.
- Do not generate an end-to-end case only because CRUD operations coexist. Generate one only when the code evidences a meaningful process that requires the complete path.
- Include state changes, dependencies, permissions, and validations encountered along the lifecycle.
- Keep CRUD operations as independent focused coverage even when an additional end-to-end case is justified.

## Deduplication Rules

Do not create several cases for the same rule through the same path.

Group related validations in one case when:

- They belong to the same form.
- They are triggered by the same action.
- The expected behavior is the same style of validation failure.

Split cases when:

- Different roles or permissions are involved.
- Different business rules or state transitions are involved.
- The setup, navigation path, or expected result differs materially.
- A negative case protects a high-risk rule that deserves standalone visibility.
