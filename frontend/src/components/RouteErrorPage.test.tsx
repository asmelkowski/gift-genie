import { render, screen, within } from '@testing-library/react';
import { createMemoryRouter, Outlet, RouterProvider } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { RouteErrorPage } from './RouteErrorPage';

function TestLayout() {
  return (
    <main aria-label="Application layout">
      <Outlet />
    </main>
  );
}

const createErrorRouter = (loader: () => never) =>
  createMemoryRouter(
    [
      {
        element: <TestLayout />,
        errorElement: <RouteErrorPage />,
        children: [
          {
            errorElement: <RouteErrorPage />,
            children: [
              {
                path: '/broken',
                loader,
                element: <p>Loaded route</p>,
                hydrateFallbackElement: <p>Loading route</p>,
              },
            ],
          },
        ],
      },
    ],
    { initialEntries: ['/broken'] }
  );

describe('RouteErrorPage', () => {
  it('shows a generic reload error inside the parent layout for child route failures', async () => {
    const router = createErrorRouter(() => {
      throw new Error('Unexpected child route failure');
    });

    render(<RouterProvider router={router} />);

    await screen.findByRole('heading', { name: 'Something went wrong' });
    const layout = screen.getByRole('main', { name: 'Application layout' });
    expect(within(layout).getByRole('heading', { name: 'Something went wrong' })).toBeVisible();
    expect(within(layout).getByRole('button', { name: 'Reload page' })).toBeVisible();
    expect(screen.queryByRole('heading', { name: 'Page not found' })).not.toBeInTheDocument();
  });

  it('uses the not-found page only for 404 route responses', async () => {
    const router = createErrorRouter(() => {
      throw new Response(null, { status: 404, statusText: 'Not Found' });
    });

    render(<RouterProvider router={router} />);

    expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeVisible();
    expect(screen.getByRole('link', { name: 'Back to groups' })).toHaveAttribute('href', '/groups');
    expect(screen.queryByRole('heading', { name: 'Something went wrong' })).not.toBeInTheDocument();
  });
});
