import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import DrawResultsPage from './DrawResultsPage';
import { useAssignmentsQuery } from '@/hooks/useAssignmentsQuery';
import { useDrawQuery } from '@/hooks/useDrawQuery';
import { useGroupDetailsQuery } from '@/hooks/useGroupDetailsQuery';

vi.mock('@/hooks/useDrawQuery', () => ({ useDrawQuery: vi.fn() }));
vi.mock('@/hooks/useAssignmentsQuery', () => ({ useAssignmentsQuery: vi.fn() }));
vi.mock('@/hooks/useGroupDetailsQuery', () => ({ useGroupDetailsQuery: vi.fn() }));
vi.mock('react-router-dom', async importOriginal => ({
  ...(await importOriginal<typeof import('react-router-dom')>()),
  useParams: () => ({ groupId: 'group-1', drawId: 'draw-1' }),
}));

const successfulDraw = {
  id: 'draw-1',
  group_id: 'group-1',
  status: 'finalized',
  created_at: '2024-01-01T00:00:00Z',
  finalized_at: '2024-01-02T00:00:00Z',
  notification_sent_at: null,
  assignments_count: 1,
};

describe('DrawResultsPage error states', () => {
  const refetchDraw = vi.fn();
  const refetchAssignments = vi.fn();

  beforeEach(() => {
    vi.mocked(useGroupDetailsQuery).mockReturnValue({
      data: undefined,
    } as ReturnType<typeof useGroupDetailsQuery>);
    vi.mocked(useAssignmentsQuery).mockReturnValue({
      data: { data: [], meta: {} },
      error: null,
      isError: false,
      isLoading: false,
      refetch: refetchAssignments,
    } as unknown as ReturnType<typeof useAssignmentsQuery>);
  });

  it('shows an accessible draw error and retries without navigating away', async () => {
    const user = userEvent.setup();
    vi.mocked(useDrawQuery).mockReturnValue({
      data: undefined,
      error: new Error('Request failed'),
      isError: true,
      isLoading: false,
      refetch: refetchDraw,
    } as unknown as ReturnType<typeof useDrawQuery>);

    render(<DrawResultsPage />);

    expect(screen.getByRole('alert')).toHaveTextContent('Unable to load draw results');
    expect(
      screen.getByText("We couldn't load these draw results. Please try again.")
    ).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Retry' }));

    expect(refetchDraw).toHaveBeenCalledOnce();
  });

  it('shows an assignments error with its own retry action', async () => {
    const user = userEvent.setup();
    vi.mocked(useDrawQuery).mockReturnValue({
      data: successfulDraw,
      error: null,
      isError: false,
      isLoading: false,
      refetch: refetchDraw,
    } as unknown as ReturnType<typeof useDrawQuery>);
    vi.mocked(useAssignmentsQuery).mockReturnValue({
      data: undefined,
      error: new Error('Assignments failed'),
      isError: true,
      isLoading: false,
      refetch: refetchAssignments,
    } as unknown as ReturnType<typeof useAssignmentsQuery>);

    render(<DrawResultsPage />);

    expect(screen.getByRole('alert')).toHaveTextContent(
      "We couldn't load the assignments for this draw. Please try again."
    );

    await user.click(screen.getByRole('button', { name: 'Retry' }));

    expect(refetchAssignments).toHaveBeenCalledOnce();
  });
});
