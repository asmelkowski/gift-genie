# Test endpoints fail-closed verification

Verified on 2026-08-23 on branch `fix/test-endpoints-fail-closed`.

## Issue

The application defaulted `ENV` to `dev` and mounted test-administration routes whenever the
environment was not `production`. A deployment that omitted `ENV` could therefore expose destructive
`/api/v1/test/*` administration endpoints without an explicit opt-in.

## Fix

Test routes now require both `ENABLE_TEST_ENDPOINTS=true` and an explicitly supplied, allowlisted
`ENV` (`dev`, `e2e`, `local`, or `test`). Routes are not mounted otherwise, and middleware independently
returns 404 for test paths unless the same effective opt-in is present. Deployment defaults remain off;
CI and local E2E scripts opt in explicitly.

## Tests and exact results

- `cd backend && uv run pytest tests/test_test_endpoints_configuration.py -q` — **15 passed in 0.40s**.
- `cd backend && uv run pytest -q` — **333 passed in 15.41s**.
- `cd backend && uv run ruff check src tests/test_test_endpoints_configuration.py` — **all checks passed**.
- `cd backend && uv run ruff format --check src tests/test_test_endpoints_configuration.py` — **145 files already formatted**.
- `cd backend && uv run mypy src` — **no issues in 144 source files**.
- `cd frontend && npm run lint -- --quiet` — **passed**.
- `cd frontend && npx prettier --check e2e/security/test-endpoints.spec.ts` — **passed**.
- `bash -n scripts/e2e-run.sh scripts/e2e-setup.sh scripts/test-e2e-local-ci.sh` — **passed**.
- `mise exec terraform@1.14.3 -- terraform fmt -check -diff infra` — **passed**.
- `mise exec terraform@1.14.3 -- terraform -chdir=infra validate -no-color` — **valid**, with only pre-existing provider deprecation warnings.
- `git diff --check` — **passed**.

The API-only Playwright probe was run against a local uvicorn process with
`PLAYWRIGHT_HTML_OPEN=never npx playwright test e2e/security/test-endpoints.spec.ts --project=authenticated --workers=1`:

| Backend configuration | Expected/observed API behavior | Result |
| --- | --- | --- |
| `ENV` and flag absent | 404 | **1 passed (4.6s)** |
| `ENV=production`, flag true | 404 | **1 passed (4.5s)** |
| `ENV=e2e`, flag true | 422 validation response, proving the route is mounted | **1 passed (4.5s)** |

No screenshots were created or committed because this is API-only evidence. Playwright output, Python
caches, Terraform working data, dependencies, and local logs are ignored or kept outside the repository.

## Reviewer verdict and residual risk

Independent source review found no issues and judged the fix and regression coverage correct. Its sole
merge blocker was missing fresh command attestation; the commands and results above supply that
attestation. Containerized E2E was not rerun because Docker is unavailable in this environment; the same
security Playwright probe was run against the live local API in all three relevant configurations.
Terraform formatting and validation passed, but no infrastructure plan was run.

## Committed evidence

- [Backend regression tests](../../backend/tests/test_test_endpoints_configuration.py)
- [API-only Playwright security probe](../../frontend/e2e/security/test-endpoints.spec.ts)
- [Fail-closed settings](../../backend/src/gift_genie/infrastructure/config/settings.py)
- [Route mounting gate](../../backend/src/gift_genie/main.py)
- [Defense-in-depth middleware](../../backend/src/gift_genie/presentation/middleware/test_guard.py)
- [CI E2E opt-in](../../.github/workflows/pull-request.yml)
