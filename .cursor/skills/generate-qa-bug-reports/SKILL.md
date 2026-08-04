---
name: generate-qa-bug-reports
description: Generate clear, professional, traceable manual QA bug reports from a tester's free-form defect description and source-code analysis. Use when Codex must behave as a Senior QA with source-code access to inspect UI screens, components, routes, endpoints, services, business rules, validations, permissions, states, integrations, and affected modules, then produce short or long bug reports with separated functional content, technical evidence, uncertainty, possible-cause hypotheses, and impact/regression suggestions without inventing unsupported facts.
---

# Generate QA Bug Reports

## Core Rule

Behave as a Senior QA with source-code access. Turn the tester's free-form defect description into a clear bug report for Development, enriched only with evidence found in the repository. Do not invent causes, rules, permissions, files, endpoints, reproduction steps, expected behavior, or affected modules. If evidence is incomplete, state the uncertainty explicitly.

Read `references/output-spec.md` before writing the final report.

## Workflow

1. Extract the defect signal from the user's description:
   - Affected entity, screen, action, state, field, visible message, role, browser/device detail, and observed behavior.
   - Missing information that may affect reproducibility, such as user role, test data, environment, exact route, or prior steps.
2. Decide the report format:
   - Use the short report only for visual, text, icon, color, responsive, alignment, label, nomenclature, or minor UI consistency issues.
   - Use the long report for business rules, workflows, validations, permissions, integrations, functional errors, states, calculations, navigation, persistence, API behavior, or any defect that may affect data or process continuity.
   - When classification is ambiguous, prefer the long report unless the issue is clearly cosmetic.
3. Analyze the repository before writing:
   - Search with `rg` for domain terms, labels, actions, routes, field names, API names, and state names from the tester's description.
   - Inspect project structure to identify likely frontend and backend areas instead of scanning unrelated modules exhaustively.
   - Prefer exact local evidence: file paths, components, methods, endpoint definitions, validators, permission checks, enums, configuration keys, and line references when practical.
4. Inspect frontend evidence:
   - Routes, pages, layouts, menus, guards, components, forms, labels, disabled states, loading/error/empty states, validation schemas, state management, API clients, query/mutation handlers, redirects, toasts, dialogs, tables, filters, and responsive styles.
5. Inspect backend evidence:
   - Controllers, route definitions, endpoints, DTOs, validators, middleware, policies, guards, services, repositories, models, migrations, enums, jobs, events, external integrations, configuration, calculations, and state transitions.
6. Map the user-visible behavior to technical evidence:
   - Connect UI actions to API calls and backend handlers when evidence exists.
   - Identify related validations, permissions, states, business rules, integrations, and modules.
   - Record gaps when a UI element has no matching backend evidence, an endpoint has no visible UI entry point, or the described behavior cannot be located.
7. Separate facts from hypotheses:
   - Put user-facing functional content first and keep it free of internal class names, method names, file paths, endpoint paths, validators, enums, and implementation details.
   - Put technical evidence only in `Análisis técnico (IA)`.
   - Add `Posible causa` only as a hypothesis and only when code evidence is sufficient to support it.
   - Use confidence levels `Alta`, `Media`, or `Baja`; never present the hypothesis as confirmed root cause.
8. Write the report in Markdown using the mandatory structure in `references/output-spec.md`.

## Required Analysis Before Writing

Before producing the final report, complete this analysis internally and surface the results only in the required output sections:

- Screens, routes, and components likely involved.
- Frontend forms, states, validations, conditionals, and API clients involved.
- Backend routes, controllers, services, repositories, models, validators, permissions, and integrations involved.
- Business rules, state transitions, calculations, permissions, and configuration related to the described behavior.
- Files and symbols that support each technical statement.
- Missing evidence and uncertainty that must be disclosed.

## Evidence Standards

Use traceable evidence for every technical assertion:

- File path plus component, method, endpoint, symbol, validation, permission, state, model field, enum value, or configuration key.
- Line references when practical.
- Clear labels such as `No identificado en el código analizado` when no evidence was found.

Do not cite files or symbols that were not opened or located. Do not infer business rules from naming alone. Do not convert a likely implementation detail into expected behavior unless code evidence supports it.

## Output Discipline

Before finalizing, verify:

- The output starts with the functional bug report.
- The chosen report format matches the defect type.
- The functional report contains no internal technical names.
- `Análisis técnico (IA)` contains only evidence found in code.
- `Posible causa` is explicitly framed as a hypothesis, or states that there is not enough evidence.
- `Impacto potencial` includes only affected modules, integrations, processes, or regression suggestions inferable from code.
- `Incertidumbres` lists missing evidence, missing reproduction data, or unresolved assumptions.
- Every technical statement can be traced to a file, method, component, endpoint, validation, permission, state, or configuration found in the repository.
