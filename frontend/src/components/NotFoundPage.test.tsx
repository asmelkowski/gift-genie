import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { NotFoundPage } from './NotFoundPage';

describe('NotFoundPage', () => {
  it('provides a friendly heading and a link back to groups', () => {
    render(
      <MemoryRouter initialEntries={['/unknown-route']}>
        <NotFoundPage />
      </MemoryRouter>
    );

    expect(screen.getByRole('heading', { name: 'Page not found' })).toBeVisible();
    expect(
      screen.getByText('The page you are looking for does not exist or may have moved.')
    ).toBeVisible();
    expect(screen.getByRole('link', { name: 'Back to groups' })).toHaveAttribute('href', '/groups');
  });
});
