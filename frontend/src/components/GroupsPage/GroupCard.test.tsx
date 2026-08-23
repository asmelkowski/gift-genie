import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { GroupCard } from './GroupCard';
import type { components } from '@/types/schema';

type GroupSummary = components['schemas']['GroupSummary'];

describe('GroupCard', () => {
  const createMockGroup = (overrides?: Partial<GroupSummary>): GroupSummary => ({
    id: 'group-1',
    name: 'Test Group',
    created_at: '2024-01-15T10:00:00Z',
    historical_exclusions_enabled: true,
    historical_exclusions_lookback: 1,
    ...overrides,
  });

  const renderCard = (group: GroupSummary) =>
    render(
      <MemoryRouter>
        <Routes>
          <Route path="/" element={<GroupCard group={group} />} />
          <Route path="/groups/:groupId" element={<h1>Group details</h1>} />
        </Routes>
      </MemoryRouter>
    );

  it('renders group details', () => {
    renderCard(
      createMockGroup({
        name: 'Family Holiday Gift Exchange',
        created_at: '2024-01-15T00:00:00Z',
      })
    );

    expect(screen.getByText('Family Holiday Gift Exchange')).toBeInTheDocument();
    expect(screen.getByText(/Created.*Jan/)).toBeInTheDocument();
  });

  it('displays historical exclusion label when enabled with default lookback', () => {
    renderCard(
      createMockGroup({
        historical_exclusions_enabled: true,
        historical_exclusions_lookback: 1,
      })
    );

    expect(screen.getByText(/Historical exclusions: 1 draw/)).toBeInTheDocument();
  });

  it('displays historical exclusion label with plural draws when lookback > 1', () => {
    renderCard(
      createMockGroup({
        historical_exclusions_enabled: true,
        historical_exclusions_lookback: 3,
      })
    );

    expect(screen.getByText(/Historical exclusions: 3 draw/)).toBeInTheDocument();
  });

  it('displays no historical exclusions label when disabled', () => {
    renderCard(
      createMockGroup({
        historical_exclusions_enabled: false,
      })
    );

    expect(screen.getByText('No historical exclusions')).toBeInTheDocument();
  });

  it('uses one semantic link and supports keyboard navigation', async () => {
    const user = userEvent.setup();
    renderCard(createMockGroup({ id: 'group-123', name: 'Keyboard Group' }));

    const link = screen.getByRole('link', { name: /Keyboard Group/ });
    expect(link).toHaveAttribute('href', '/groups/group-123');
    expect(link.querySelectorAll('a, button, input, select, textarea')).toHaveLength(0);

    await user.tab();
    expect(link).toHaveFocus();
    await user.keyboard('{Enter}');

    expect(screen.getByRole('heading', { name: 'Group details' })).toBeInTheDocument();
  });

  it('applies hover and visible focus styling classes', () => {
    renderCard(createMockGroup());

    const link = screen.getByRole('link', { name: /Test Group/ });
    const card = link.querySelector('[data-slot="card"]');
    expect(link.className).toMatch(/focus-visible:ring-2/);
    expect(card?.className).toMatch(/hover:shadow-xl/);
    expect(card?.className).toMatch(/transition-all/);
  });
});
