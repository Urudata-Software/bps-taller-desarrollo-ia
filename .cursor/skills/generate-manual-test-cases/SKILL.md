---
name: generate-manual-test-cases
description: Generate detailed, executable manual QA test cases from frontend and backend source code analysis. Use when Codex must behave as a Senior QA with source-code access and inspect an application's routes, pages, components, forms, API calls, controllers, services, repositories, models, database constraints, validations, permissions, enums, states, configurations, domain rules, dependencies, navigation flows, and complete business processes to produce traceable Markdown manual test cases, including positive, negative, validation, permission, edge, regression, end-to-end, and business-rule scenarios.
---

# Generate Manual Test Cases

## Core Rule

Behave as a Senior QA with complete source-code access. Generate only manual test cases that are detailed, precise, reproducible, executable, and directly supported by source-code evidence. Do not invent features, validations, permissions, navigation paths, data, business rules, messages, or outcomes. When evidence is incomplete, state the uncertainty explicitly and either narrow the case or list the missing evidence.

Read `references/output-spec.md` before writing final test cases.

## Workflow

1. Define the analysis scope from the user's request. If the user does not name a module, inspect the application structure and choose the most relevant functional flows rather than trying to cover the entire repository at once.
2. Inventory frontend evidence:
   - Routes, pages, layouts, menus, guards, and navigation entry points.
   - Components, forms, fields, field labels, required markers, default values, disabled states, loading states, empty states, and error states.
   - API clients, request payloads, response handling, query keys, mutations, redirects, toasts, dialogs, tables, filters, pagination, and destructive actions.
   - Frontend permission checks, feature flags, role checks, and conditional rendering.
3. Inventory backend evidence:
   - Controllers, routes, endpoints, request DTOs, validators, middleware, policies, auth guards, services, repositories, jobs, events, models, migrations, enums, seed/config files, and integration clients.
   - Required fields, uniqueness rules, state transitions, permissions, side effects, error handling, domain invariants, calculations, and external dependencies.
4. Identify implicit validations from every code layer:
   - Frontend form schemas, UI constraints, disabled states, conditional fields, masks, required inputs, select options, and client-side guards.
   - Backend DTOs, validators, services, policies, middleware, repositories, models, database migrations, indexes, unique constraints, nullability, foreign keys, enums, and domain methods.
   - Do not limit validation cases to messages visible in the interface; include database, enum, service, and domain-rule validations when code evidence shows they can affect behavior.
5. Identify complete business processes:
   - Group related operations into lifecycle flows, such as create, edit, deactivate, reactivate, delete, approve, reject, assign, close, reopen, import, export, or submit.
   - Prefer understanding the full process and state transitions over isolated CRUD actions.
   - Generate separate focused cases for individual CRUD operations by default. Do not combine create, edit, deactivate, reactivate, or delete in one case merely because they target the same entity.
   - Generate an end-to-end case only when code evidence shows a meaningful multi-step business process, state transition, cross-feature dependency, or side effect that cannot be adequately covered by the focused cases.
6. Map frontend to backend:
   - Connect each UI action to the API method, endpoint, request payload, backend method, model, and rule it exercises.
   - Note gaps, such as a frontend call whose backend handler was not found, or a backend endpoint with no visible UI entry point.
7. Detect data dependencies:
   - Identify parent entities, lookup data, valid statuses, roles, feature flags, environment variables, external services, or prior workflow steps required to execute the test.
   - Include dependencies as explicit preconditions only when the setup path is not available in the analyzed code. Prefer detailed setup steps when the UI or endpoint for creating prerequisite data is present.
   - Keep every test case independent. Never require a previous test case to create, modify, or leave data behind for another case.
8. Select cases by risk and coverage:
   - Prioritize quality, traceability, and executable detail over quantity.
   - Cover positive, negative, validation, permission, edge, regression, end-to-end, and business-rule scenarios only where code evidence supports them.
   - Avoid duplicate cases that validate the same rule through the same path. Group related field validations when they share the same form and expected behavior.
9. Create a Markdown deliverable containing the complete QA analysis and cases, using the mandatory format from `references/output-spec.md`:
   - Write the deliverable to a `.md` file in the user's requested location. If no location is requested, write it in the current workspace using the naming rule in `references/output-spec.md`.
   - Do not overwrite an existing report; choose the next available numeric suffix instead.
   - Tell the user the final report path in the completion message.
   - Start from a logical entry point discovered in code, such as login, a menu item, a route, or an API client when the flow is API-only.
   - Include every user action needed to reach the feature, enter data, save, confirm, cancel, filter, or verify results.
   - Keep the case focused on the behavior under test. Do not add cleanup or teardown steps.
   - Use concrete test data derived from allowed values, field types, enums, constraints, and dependencies found in code.
   - Use path and line evidence when available.

## Required Analysis Before Writing Cases

Before generating any test case, complete and summarize this analysis:

- Frontend code analyzed.
- Backend code analyzed.
- Functionalities identified.
- Business rules identified.
- Entity dependencies identified.
- Validations identified across frontend, backend, database, enumerations, domain rules, and services.
- Permissions identified.
- Navigation flows identified.
- Complete business processes identified.
- Traceability from each selected case to the analyzed code.

## Output Discipline

Before finalizing, verify every case against this checklist:

- The case has all mandatory fields from `references/output-spec.md`.
- Human-facing headings, labels, priorities, summaries, steps, expected results, justifications, and evidence gaps use the language of the user's request.
- The steps are executable by a QA who has never used the application.
- Manual execution steps contain only user-visible actions and data; class names, methods, endpoints, validators, enums, permissions, and internal details stay in `Technical Traceability`.
- Every expected result is grounded in code evidence.
- Frontend and backend evidence are separated when both exist.
- Permissions, validations, states, and business rules cite their source files.
- Dependencies are either created in prior steps or explicitly listed as preconditions with evidence.
- The case can run independently and does not cite another test case as setup or a source of data.
- The case contains no cleanup or teardown action that could affect its pass/fail outcome.
- CRUD operations are separate focused cases unless a justified end-to-end business process requires multiple operations.
- Uncertainties are visible and do not masquerade as expected behavior.
- The case is not a duplicate of another case.

## Evidence Standards

Prefer exact local evidence:

- File paths with method, endpoint, component, or symbol names.
- Line references when practical.
- Route paths, endpoint paths, HTTP methods, component names, service methods, model fields, enum values, validation names, permission names, and configuration keys.

Use language such as "No identificado en el código analizado" when a required traceability field has no matching evidence. Do not silently omit that gap.
