# Frontend navigation and error handling verification

Verified on `fix/frontend-navigation-errors` on 2026-08-23 (UTC).

## Original issues

- Group cards used click handlers rather than native links. They did not provide reliable keyboard navigation or link semantics, and card composition risked nested interactive controls.
- Draw and assignment request failures redirected or degraded to a not-found experience instead of preserving context, explaining the failure, and offering an accessible retry action.
- Protected child-route failures had no local route boundary, and unknown authenticated URLs had no friendly in-layout fallback.
- Retried 500 responses could render duplicate global error toasts while the page also rendered its inline recovery state.

## Implementation

- Group cards are now one focus-visible React Router `Link`, with no nested interactive elements.
- Draw and assignment failures render localized `role="alert"` content and retry the failed query in place. Empty, invalid, and forbidden result states also remain in context.
- Protected child routes use `RouteErrorPage`; authenticated wildcard routes render `NotFoundPage` with a link back to groups. Copy is localized in English, German, and Polish.
- Global 500 toasts use a stable status-based toast ID so query retries update one toast rather than showing duplicates.
- Focused unit and Playwright coverage checks link semantics/keyboard activation, route fallbacks, friendly error copy, single-toast behavior, and successful retry.
- Playwright's local web server uses the repository's npm script.

## Proof screenshots

Draw-results failure with friendly inline copy and Retry action:

![Draw-results error recovery state](assets/frontend-draw-results-error.png)

Authenticated wildcard fallback:

![Authenticated page-not-found fallback](assets/frontend-not-found.png)

| Asset | SHA-256 |
|---|---|
| `assets/frontend-draw-results-error.png` | `7d4f0cdd39252f53dfc88f5c6cd89f61e1c514a4a6b71f6deecab86f84d41aac` |
| `assets/frontend-not-found.png` | `840b4f2bf90ebf57cce6180a8e5e9cd7d0fcb40acfbf9df451cc1834c2177f00` |

The committed proof images are identical to the Playwright Linux/Chromium snapshot baselines used by the passing run.

## Validation evidence

Run from `frontend/` unless stated otherwise:

| Command | Result | Evidence |
|---|---|---|
| `timeout 180s npx vitest run src/components/GroupsPage/GroupCard.test.tsx src/components/GroupsPage/GroupsGrid.test.tsx src/components/NotFoundPage.test.tsx src/components/RouteErrorPage.test.tsx src/pages/DrawResultsPage.test.tsx --reporter=verbose` | PASS | 5 files, 15 tests passed; duration 9.33s. |
| `timeout 180s npm run lint` | PASS | ESLint exited 0 with no findings. |
| `timeout 240s npm run build` | PASS | TypeScript and Vite built 1,978 modules in 8.13s. The existing 500 kB chunk-size advisory remained (`642.38 kB`, `192.58 kB` gzip). |
| `timeout 300s env PLAYWRIGHT_HTML_OPEN=never npx playwright test e2e/navigation-errors.spec.ts --reporter=line --workers=1` | PASS | 3/3 authenticated desktop Chromium tests passed in 27.1s after the final formatting change. |
| `timeout 180s npm run format:check` | PASS | All files matched Prettier after formatting the new Playwright spec. |
| `git diff --check` | PASS | No whitespace errors (final pre-commit check). |

The first format check identified only `e2e/navigation-errors.spec.ts`; `npx prettier --write e2e/navigation-errors.spec.ts` corrected it before the passing checks above. No HTML reporter was used and no Playwright report server remained running.

## Local-only Playwright artifacts

These ignored artifacts support local debugging and are intentionally not committed:

- `frontend/test-results/navigation-errors-Navigati-dd5c9-ard-without-nested-controls-authenticated/trace.zip`
- `frontend/test-results/navigation-errors-Navigati-dd5c9-ard-without-nested-controls-authenticated/video.webm`
- `frontend/test-results/navigation-errors-Navigati-c1ecf-ers-when-Retry-is-activated-authenticated/trace.zip`
- `frontend/test-results/navigation-errors-Navigati-c1ecf-ers-when-Retry-is-activated-authenticated/video.webm`
- `frontend/test-results/navigation-errors-Navigati-3afac-llback-for-an-unknown-route-authenticated/trace.zip`
- `frontend/test-results/navigation-errors-Navigati-3afac-llback-for-an-unknown-route-authenticated/video.webm`

`frontend/test-results/.last-run.json` records `"status": "passed"` with no failed tests. The line reporter generated no HTML report.

## Residual risks

- E2E requests are fixture-backed and cover desktop Chromium only.
- No broad axe, mobile viewport, or screen-reader audit was performed.
- Status-based toast deduplication intentionally collapses simultaneous 5xx notifications with the same status into one visible toast.
- The existing production bundle chunk-size advisory is unchanged and outside this fix.
