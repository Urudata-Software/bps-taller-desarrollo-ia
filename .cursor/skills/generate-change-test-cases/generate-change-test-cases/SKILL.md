---
name: generate-change-test-cases
description: Generate detailed, executable manual QA test cases from the code changes in the current Git branch, including targeted implementation or fix coverage and evidence-based regression coverage. Use when Codex must compare a branch, commits, pull request, staged changes, or working-tree changes against a base branch; inspect changed frontend and backend code plus affected callers and dependencies; and produce a traceable Markdown test report for what changed and what else should be tested to detect regressions.
---

# Generate Change Test Cases

## Core Rule

Behave as a Senior QA reviewing the current branch's code changes. Generate only detailed, reproducible, independent manual test cases that source-code evidence supports. Cover both the behavior intentionally changed and the existing behaviors that may regress because of those changes. Do not invent functionality, rules, navigation, validations, or expected results.

Read `references/output-spec.md` before writing the report.

## Determine the Comparison Scope

1. Confirm that the current directory is a Git repository and identify the current branch, HEAD commit, working-tree status, staged changes, and available local and remote branches.
2. Use the base branch explicitly named by the user. Otherwise, detect the repository's default branch from `origin/HEAD`, then use a local or remote `main`, `master`, or `develop` branch when available.
3. Calculate the merge base between the current branch and the selected base branch. Compare `merge-base..HEAD` to identify committed branch changes.
4. Include staged and unstaged working-tree changes unless the user explicitly limits the scope to committed changes.
5. If no base branch can be established, report the evidence gap and ask the user for a base branch or commit. Do not silently compare against an arbitrary branch.
6. Record the base reference, merge-base commit, HEAD commit, and whether uncommitted changes were included in the report.

## Analyze the Change Impact

1. Inventory added, modified, renamed, and deleted files. Review diffs and relevant commit messages.
2. For each meaningful change, identify the affected user-facing behavior and classify it as a new feature, fix, validation change, permission change, state change, data change, API contract change, configuration change, refactor, or unknown.
3. Read the surrounding implementation, not only the diff:
   - Frontend routes, pages, components, forms, API clients, state management, guards, navigation, and visible outcomes.
   - Backend controllers, endpoints, DTOs, validators, services, repositories, models, migrations, enums, policies, jobs, events, configurations, and integrations.
4. Trace each changed symbol to its callers, consumers, parent entities, dependent modules, shared components, shared services, database constraints, and external integrations.
5. Identify changed and implicit validations, permissions, state transitions, business rules, data dependencies, side effects, error handling, loading/empty states, and backward-compatibility risks.
6. Distinguish direct coverage from regression coverage:
   - **Changed behavior**: tests that prove the implementation or fix works.
   - **Regression coverage**: tests for unchanged behaviors plausibly affected by shared code, contracts, dependencies, state transitions, or side effects.
   - Write them in separate report sections, but use the exact same test case format for both groups.
7. If the diff is purely technical and no credible user-facing test path is evidenced, explain that limitation and produce only justified regression or smoke coverage.

## Select and Write Cases

1. Prioritize impact, data integrity, authorization, business criticality, integration risk, and shared-code blast radius over the number of cases.
2. Generate focused, independent cases. Each case must declare its own preconditions and data; never depend on another test case, execution order, shared durable data, cleanup, or teardown.
3. Generate separate CRUD cases by default. Do not combine create, edit, deactivate/reactivate, or delete merely because the changes affect the same entity.
4. Generate a multi-operation end-to-end case only when the changed code evidences a meaningful business process, state transition, cross-feature dependency, notification, calculation, integration, or other side effect requiring that sequence.
5. Include positive, negative, validation, permission, edge, regression, end-to-end, and business-rule cases only when the diff and surrounding code support them.
6. Keep manual steps entirely user-facing. Put class names, methods, endpoints, enums, permissions, validators, and implementation details in technical traceability, not in the execution path.
7. Do not include cleanup, teardown, reset, deletion, or restoration after the behavior under test. Test-environment maintenance is outside the case and must not affect its result.
8. Write the report to a Markdown file according to `references/output-spec.md`, and provide its path in the final response.

## Final Review

Before finalizing, verify that:

- The report states exactly what Git comparison was analyzed.
- Each case maps to changed code or an evidence-based regression impact path.
- Regression cases appear as additional cases in their own report section; do not add regression-only fields to the test case template.
- All cases are executable by a QA analyst who has not used the application.
- Cases are independent and have no cleanup or dependencies on other cases.
- Evidence gaps and uncertain impacts are visible rather than presented as facts.
