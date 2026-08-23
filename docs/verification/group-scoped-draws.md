# Group-scoped draw route verification

## Issue and IDOR scenario

A caller authorized for group `B` could put a draw ID owned by group `A` into a nested URL under
`/groups/B/draws/{draw_id}`. The detailed draw use cases previously loaded only by `draw_id`, so the
path's `group_id` did not bind the requested draw to its parent resource. This was an insecure direct
object reference risk, including on mutating operations.

## Solution

All six detailed-route DTOs now carry `group_id`, every route passes the path value, and every use
case resolves the draw with `DrawRepository.get_by_group_and_id(group_id, draw_id)`. The repository
contract exposes that lookup; the SQLAlchemy adapter's query constrains both `DrawModel.id` and
`DrawModel.group_id`. A mismatched pair returns `DrawNotFoundError`/HTTP 404 before downstream
reads, writes, assignment generation, or notifications.

## Verification matrix

| Operation | Route | Cross-group result | No-side-effect evidence | Same-group evidence |
| --- | --- | --- | --- | --- |
| Read | `GET /api/v1/groups/{group_id}/draws/{draw_id}` | 404 `draw_not_found` | No downstream repository/service calls | `test_create_and_get_draw`, `test_get_draw_success` |
| Delete | `DELETE /api/v1/groups/{group_id}/draws/{draw_id}` | 404 `draw_not_found` | `delete` and `update` not called; draw retained | `test_delete_draw`, `test_delete_draw_success` |
| Execute | `POST /api/v1/groups/{group_id}/draws/{draw_id}/execute` | 404 `draw_not_found` | No member/exclusion reads, assignment creation, or draw update | `test_execute_finalize_notify_draw_flow`, `test_execute_draw_success` |
| Finalize | `POST /api/v1/groups/{group_id}/draws/{draw_id}/finalize` | 404 `draw_not_found` | No assignment count or draw update | `test_execute_finalize_notify_draw_flow`, `test_finalize_draw_success` |
| Notify | `POST /api/v1/groups/{group_id}/draws/{draw_id}/notify` | 404 `draw_not_found` | No assignment/member reads, notification, or draw update | `test_execute_finalize_notify_draw_flow`, `test_notify_draw_success` |
| Assignments | `GET /api/v1/groups/{group_id}/draws/{draw_id}/assignments` | 404 `draw_not_found` | No assignment/member reads; assignment state unchanged | `test_execute_finalize_notify_draw_flow`, assignment use-case success tests |

The parameterized use-case test
[`test_detailed_draw_operations_reject_cross_group_without_side_effects`](../../backend/tests/test_draw_use_cases.py)
asserts the scoped lookup for all six operations and asserts that downstream repositories and the
notification service are not invoked. The parameterized API test
[`test_detailed_draw_endpoints_reject_cross_group_without_mutation`](../../backend/tests/test_draws_api.py)
asserts all six 404 responses and that draw, assignment, and notification state remain unchanged.
[`test_draw_get_by_group_and_id_rejects_other_group`](../../backend/tests/test_draw_repositories.py)
verifies the database adapter rejects a non-owning group while accepting the owning group.

## Commands and exact results

Final reviewer/host validation:

- `cd backend && uv run pytest -q tests/test_draws_api.py tests/test_draw_use_cases.py tests/test_list_assignments_use_case.py tests/test_draw_repositories.py tests/test_admin_permissions_api.py` — **64 passed in 1.41s**.
- `cd backend && uv run pytest -q` — **331 passed in 32.55s**.
- `cd backend && uv run ruff check .` and formatting validation — **passed**.
- `cd backend && uv run mypy src/` — **Success: no issues found in 144 source files**.
- `git diff --check` — **passed**.

Publication-retry validation repeated the same focused and full test commands: **64 passed in 1.81s**
and **331 passed in 7.69s**. `uv run ruff check .`, `uv run ruff format --check .`, mypy, and
`git diff --check` also passed; Ruff reported **194 files already formatted**.

## Reviewer verdict and residual risk

Verdict: **PASS / Merge OK**. Independent review found no P0, P1, or P2 findings and confirmed route
propagation, two-ID repository scoping, all-six cross-group/no-side-effect coverage, and same-group
coverage.

Residual risk: repository integration tests used SQLite; this validation did not exercise a live
PostgreSQL service. The query uses portable SQLAlchemy equality predicates, but PostgreSQL remains
covered only by normal deployment/integration validation.

## Evidence and trace paths

Committed evidence:

- [`backend/tests/test_draw_use_cases.py`](../../backend/tests/test_draw_use_cases.py)
- [`backend/tests/test_draws_api.py`](../../backend/tests/test_draws_api.py)
- [`backend/tests/test_draw_repositories.py`](../../backend/tests/test_draw_repositories.py)
- [`backend/tests/test_list_assignments_use_case.py`](../../backend/tests/test_list_assignments_use_case.py)
- [`backend/tests/test_admin_permissions_api.py`](../../backend/tests/test_admin_permissions_api.py)
- This report: `docs/verification/group-scoped-draws.md`

Host-local orchestration trace (not committed):
`/root/.pi/agent/sessions/--root-gift-genie--/2026-08-23T20-25-05-224Z_01a0304c-59c8-752d-9378-392fa93367d3/94b4b169-93ac-4237-adb7-9b75c395a6b2/run-0/session.jsonl`.
Transient pytest, mypy, Ruff, bytecode, and coverage artifacts are excluded from committed evidence.
