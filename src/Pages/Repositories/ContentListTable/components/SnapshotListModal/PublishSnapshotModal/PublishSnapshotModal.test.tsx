import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { publishSnapshot } from 'services/AdminPartnerRepos/AdminPartnerReposApi';
import {
  FETCH_TEMPLATE_KEY,
  GET_TEMPLATES_KEY,
  GET_TEMPLATE_PACKAGES_KEY,
  TEMPLATE_ERRATA_KEY,
  TEMPLATE_SNAPSHOTS_KEY,
  TEMPLATES_FOR_SNAPSHOTS,
} from 'services/Templates/TemplateQueries';
import { ReactQueryTestWrapper } from 'testingHelpers';
import PublishSnapshotModal from './PublishSnapshotModal';

const mockNavigate = jest.fn();
const mockRepoUUID = 'fcbf25df-17e1-4379-8fc9-019e11df42ce';
const mockUseLocation = jest.fn<Partial<Location>, []>();

jest.mock('react-router-dom', () => ({
  useNavigate: () => mockNavigate,
  useLocation: () => mockUseLocation(),
  useParams: () => ({ repoUUID: mockRepoUUID }),
}));

jest.mock('Hooks/useRootPath', () => () => 'someUrl');

jest.mock('services/AdminPartnerRepos/AdminPartnerReposApi');
jest.mock('Hooks/useNotification', () => () => ({ notify: jest.fn() }));

jest.mock('middleware/AppContext', () => ({
  useAppContext: () => ({
    rbac: { repoRead: true, repoWrite: true },
    features: { snapshots: { enabled: true, accessible: true } },
    contentOrigin: [],
    setContentOrigin: jest.fn(),
  }),
}));

beforeEach(() => {
  jest.clearAllMocks();
  mockUseLocation.mockReturnValue({ search: '?snapshotUUID=snap-123' });
});

it.each([
  ['Publish', '', true],
  ['Unpublish', '&action=unpublish', false],
] as const)(
  'confirms %s with the requested publication state',
  async (label, action, published) => {
    const user = userEvent.setup();
    mockUseLocation.mockReturnValue({ search: `?snapshotUUID=snap-123${action}` });
    jest.mocked(publishSnapshot).mockResolvedValue(undefined);
    const queryClient = new QueryClient();
    const templateKeys = [
      [GET_TEMPLATES_KEY, 1, 20],
      [FETCH_TEMPLATE_KEY, 'template-1'],
      [TEMPLATE_SNAPSHOTS_KEY, 'template-1', 1, 20],
      [TEMPLATES_FOR_SNAPSHOTS, mockRepoUUID, 'snap-123'],
      [GET_TEMPLATE_PACKAGES_KEY, 1, 20, '', 'template-1'],
      [TEMPLATE_ERRATA_KEY, 'template-1', 1, 20],
    ];
    templateKeys.forEach((key) => queryClient.setQueryData(key, {}));
    render(
      <QueryClientProvider client={queryClient}>
        <PublishSnapshotModal />
      </QueryClientProvider>,
    );

    expect(screen.getByText(`${label} snapshot?`)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: label }));
    await waitFor(() =>
      expect(mockNavigate).toHaveBeenCalledWith(`someUrl/repositories/${mockRepoUUID}/snapshots`),
    );
    expect(publishSnapshot).toHaveBeenCalledTimes(1);
    expect(publishSnapshot).toHaveBeenCalledWith(mockRepoUUID, 'snap-123', published);
    for (const key of templateKeys) {
      expect(queryClient.getQueryState(key)?.isInvalidated).toBe(!published);
    }
  },
);

it('cancels unpublishing without changing the snapshot', async () => {
  const user = userEvent.setup();
  mockUseLocation.mockReturnValue({ search: '?snapshotUUID=snap-123&action=unpublish' });
  render(
    <ReactQueryTestWrapper>
      <PublishSnapshotModal />
    </ReactQueryTestWrapper>,
  );

  await user.click(screen.getByRole('button', { name: 'Cancel' }));
  expect(publishSnapshot).not.toHaveBeenCalled();
  expect(mockNavigate).toHaveBeenCalledWith(`someUrl/repositories/${mockRepoUUID}/snapshots`);
});
