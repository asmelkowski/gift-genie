import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { GroupsGrid } from './GroupsGrid';
import type { components } from '@/types/schema';

type GroupSummary = components['schemas']['GroupSummary'];

describe('GroupsGrid', () => {
  const createMockGroup = (overrides?: Partial<GroupSummary>): GroupSummary => ({
    id: 'group-1',
    name: 'Test Group',
    created_at: '2024-01-15T10:00:00Z',
    historical_exclusions_enabled: true,
    historical_exclusions_lookback: 1,
    ...overrides,
  });

  const renderGrid = (groups: GroupSummary[]) =>
    render(
      <MemoryRouter>
        <GroupsGrid groups={groups} />
      </MemoryRouter>
    );

  it('renders empty state when no groups provided', () => {
    const { container } = renderGrid([]);

    const grid = container.querySelector('.grid');
    expect(grid?.children.length).toBe(0);
  });

  it('renders one link for each group', () => {
    const groups = [
      createMockGroup({ id: 'group-1', name: 'Group 1' }),
      createMockGroup({ id: 'group-2', name: 'Group 2' }),
      createMockGroup({ id: 'group-3', name: 'Group 3' }),
    ];

    renderGrid(groups);

    expect(screen.getByRole('link', { name: /Group 1/ })).toHaveAttribute(
      'href',
      '/groups/group-1'
    );
    expect(screen.getByRole('link', { name: /Group 2/ })).toHaveAttribute(
      'href',
      '/groups/group-2'
    );
    expect(screen.getByRole('link', { name: /Group 3/ })).toHaveAttribute(
      'href',
      '/groups/group-3'
    );
  });

  it('renders correct CSS grid classes for responsive layout', () => {
    const { container } = renderGrid([createMockGroup()]);

    const gridContainer = container.querySelector('div[class*="grid"]');
    expect(gridContainer?.className).toMatch(/grid-cols-1/);
    expect(gridContainer?.className).toMatch(/md:grid-cols-2/);
    expect(gridContainer?.className).toMatch(/lg:grid-cols-3/);
  });

  it('applies correct gap between grid items', () => {
    const { container } = renderGrid([
      createMockGroup({ id: 'group-1' }),
      createMockGroup({ id: 'group-2' }),
    ]);

    const gridContainer = container.querySelector('div[class*="grid"]');
    expect(gridContainer?.className).toMatch(/gap-4/);
  });
});
