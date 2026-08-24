import { expect, test } from '@playwright/test';

const apiBaseUrl = process.env.CI ? 'http://backend:8000' : 'http://localhost:8000';
const expectTestEndpointsEnabled = process.env.E2E_EXPECT_TEST_ENDPOINTS_ENABLED === 'true';

test.describe('Test-administration endpoint exposure', () => {
  test('matches the backend explicit opt-in', async ({ request }) => {
    const response = await request.post(`${apiBaseUrl}/api/v1/test/users`, {
      data: {},
    });

    if (expectTestEndpointsEnabled) {
      // A validation response proves the route is mounted without creating test data.
      expect(response.status()).toBe(422);
    } else {
      expect(response.status()).toBe(404);
      await expect(response.json()).resolves.toEqual({ detail: 'Not Found' });
    }
  });
});
