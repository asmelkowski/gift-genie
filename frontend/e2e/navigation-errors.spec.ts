import { expect, test, type Page, type Route } from '@playwright/test';

const json = (route: Route, body: unknown, status = 200) =>
  route.fulfill({
    status,
    contentType: 'application/json',
    body: JSON.stringify(body),
  });

const authenticate = async (page: Page) => {
  await page.addInitScript(() => {
    window.localStorage.setItem('i18nextLng', 'en');
  });
  await page.route('**/api/v1/auth/me', route =>
    json(route, {
      id: 'navigation-user',
      email: 'navigation@example.com',
      name: 'Navigation Tester',
      role: 'user',
    })
  );
};

test.use({ trace: 'on', video: 'on' });

const groupDetail = {
  id: 'group-keyboard',
  name: 'Keyboard Group',
  admin_user_id: 'navigation-user',
  historical_exclusions_enabled: false,
  historical_exclusions_lookback: 1,
  created_at: '2024-01-15T10:00:00Z',
  updated_at: '2024-01-15T10:00:00Z',
  stats: { member_count: 3, active_member_count: 3 },
};

test.describe('Navigation and error fallbacks', () => {
  test.beforeEach(async ({ page }) => {
    await authenticate(page);
  });

  test('opens a group card with the keyboard without nested controls', async ({ page }) => {
    await page.route('**/api/v1/groups?**', route =>
      json(route, {
        data: [
          {
            id: 'group-keyboard',
            name: 'Keyboard Group',
            created_at: '2024-01-15T10:00:00Z',
            historical_exclusions_enabled: false,
            historical_exclusions_lookback: 1,
          },
        ],
        meta: { total: 1, page: 1, page_size: 12, total_pages: 1 },
      })
    );
    await page.route('**/api/v1/groups/group-keyboard', route => json(route, groupDetail));

    await page.goto('/groups');

    const groupLink = page.getByRole('link', { name: /Keyboard Group/ });
    await expect(groupLink).toHaveAttribute('href', '/groups/group-keyboard');
    await expect(groupLink.locator('a, button, input, select, textarea')).toHaveCount(0);

    for (let tabPresses = 0; tabPresses < 20; tabPresses += 1) {
      await page.keyboard.press('Tab');
      if (await groupLink.evaluate(element => element === document.activeElement)) {
        break;
      }
    }
    await expect(groupLink).toBeFocused();
    await page.keyboard.press('Enter');

    await expect(page).toHaveURL(/\/groups\/group-keyboard$/);
    await expect(page.getByRole('heading', { name: 'Group Details' })).toBeVisible();
  });

  test('shows a draw-results error and recovers when Retry is activated', async ({ page }) => {
    let drawShouldSucceed = false;
    let drawRequests = 0;

    await page.route('**/api/v1/groups/group-error/draws/draw-error', route => {
      drawRequests += 1;
      if (!drawShouldSucceed) {
        return json(route, { detail: 'Temporary draw failure' }, 500);
      }
      return json(route, {
        id: 'draw-error',
        group_id: 'group-error',
        status: 'finalized',
        created_at: '2024-01-01T00:00:00Z',
        finalized_at: '2024-01-02T00:00:00Z',
        notification_sent_at: null,
        assignments_count: 1,
      });
    });
    await page.route('**/api/v1/groups/group-error/draws/draw-error/assignments?**', route =>
      json(route, {
        data: [
          {
            id: 'assignment-1',
            draw_id: 'draw-error',
            giver_member_id: 'member-1',
            receiver_member_id: 'member-2',
            giver_name: 'Alex',
            receiver_name: 'Sam',
            created_at: '2024-01-01T00:00:00Z',
          },
        ],
        meta: {},
      })
    );
    await page.route('**/api/v1/groups/group-error', route =>
      json(route, { ...groupDetail, id: 'group-error', name: 'Retry Group' })
    );

    await page.goto('/groups/group-error/draws/draw-error/results');

    const errorAlert = page.getByRole('alert');
    await expect(errorAlert).toContainText('Unable to load draw results', { timeout: 15000 });
    await expect(errorAlert).toContainText(
      "We couldn't load these draw results. Please try again."
    );
    await expect(page.getByRole('button', { name: 'Retry' })).toBeVisible();
    const serverErrorToast = page.getByText('Server error (500). Please try again later.', {
      exact: true,
    });
    await expect(serverErrorToast).toHaveCount(1);
    await expect(serverErrorToast).toBeHidden({ timeout: 10000 });
    await expect(page).toHaveScreenshot('draw-results-error.png', {
      animations: 'disabled',
      caret: 'hide',
    });

    const requestsBeforeRetry = drawRequests;
    drawShouldSucceed = true;
    await page.getByRole('button', { name: 'Retry' }).click();

    await expect(page.getByRole('heading', { name: 'Draw Results' })).toBeVisible();
    expect(drawRequests).toBeGreaterThan(requestsBeforeRetry);
  });

  test('shows a friendly fallback for an unknown route', async ({ page }) => {
    await page.goto('/this-route-does-not-exist');

    await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Back to groups' })).toHaveAttribute(
      'href',
      '/groups'
    );
    await expect(page).toHaveScreenshot('not-found.png', {
      animations: 'disabled',
      caret: 'hide',
    });
  });
});
