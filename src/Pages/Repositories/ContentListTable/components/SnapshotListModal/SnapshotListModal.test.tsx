import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import SnapshotListModal from './SnapshotListModal';
import {
  ReactQueryTestWrapper,
  defaultContentItemWithSnapshot,
  defaultMetaItem,
  defaultSnapshotItem,
} from 'testingHelpers';
import { useFetchContent, useGetSnapshotList } from 'services/Content/ContentQueries';
import { ContentOrigin, SnapshotItem } from 'services/Content/ContentApi';
import { usePartnerFeatures } from 'Hooks/featureFlags';

jest.mock('Hooks/useRootPath', () => () => 'someUrl');

jest.mock('services/Content/ContentQueries', () => ({
  useFetchContent: jest.fn(),
  useGetSnapshotList: jest.fn(),
  useGetRepoConfigFileQuery: () => ({ mutateAsync: jest.fn() }),
}));

const mockNavigate = jest.fn();

jest.mock('react-router-dom', () => ({
  useNavigate: () => mockNavigate,
  Outlet: () => <></>,
  useOutletContext: jest.fn(),
  useParams: () => ({
    repoUUID: 'some-uuid',
  }),
}));

jest.mock('middleware/AppContext', () => ({
  useAppContext: () => ({
    rbac: { repoRead: true, repoWrite: true },
    contentOrigin: [ContentOrigin.EXTERNAL, ContentOrigin.UPLOAD],
    setContentOrigin: jest.fn(),
  }),
}));

jest.mock('Hooks/featureFlags', () => ({
  usePartnerFeatures: jest.fn(),
}));

const mockPartnerFeatures = (isPartnerAdmin = false) =>
  (usePartnerFeatures as jest.Mock).mockReturnValue({ partnerReposOn: true, isPartnerAdmin });

beforeEach(() => {
  mockNavigate.mockClear();
  mockPartnerFeatures();
});

it('Render 1 item', () => {
  (useFetchContent as jest.Mock).mockImplementation(() => ({
    data: defaultContentItemWithSnapshot,
  }));
  (useGetSnapshotList as jest.Mock).mockImplementation(() => ({
    data: {
      meta: defaultMetaItem,
      data: [defaultSnapshotItem],
    },
    isLoading: false,
    isFetching: false,
  }));
  const { getByText } = render(
    <ReactQueryTestWrapper>
      <SnapshotListModal />
    </ReactQueryTestWrapper>,
  );

  expect(getByText('View list of snapshots for AwesomeNamewwyylse12.')).toBeInTheDocument();
  expect(
    getByText((defaultSnapshotItem.content_counts['rpm.package'] as number)?.toString()),
  ).toBeInTheDocument();
});

it('Render 20 items', () => {
  (useFetchContent as jest.Mock).mockImplementation(() => ({
    data: defaultContentItemWithSnapshot,
  }));
  (useGetSnapshotList as jest.Mock).mockImplementation(() => ({
    data: {
      meta: { ...defaultMetaItem, count: 21 },
      data: Array(20)
        .fill(defaultSnapshotItem)
        .map((val, index) => ({
          ...val,
          uuid: `${val.uuid}-${index}`,
          content_counts: {
            ...val.content_counts,
            'rpm.package': val.content_counts['rpm.package'] + index,
          },
        })),
    },
    isLoading: false,
    isFetching: false,
  }));

  const { getByText } = render(
    <ReactQueryTestWrapper>
      <SnapshotListModal />
    </ReactQueryTestWrapper>,
  );

  expect(getByText('View list of snapshots for AwesomeNamewwyylse12.')).toBeInTheDocument();
  expect(
    getByText((defaultSnapshotItem.content_counts['rpm.package'] as number)?.toString()),
  ).toBeInTheDocument();
});

it('Render loading state', () => {
  (useFetchContent as jest.Mock).mockImplementation(() => ({
    data: undefined,
  }));
  (useGetSnapshotList as jest.Mock).mockImplementation(() => ({
    data: undefined,
    isLoading: true,
    isFetching: true,
  }));

  const { getByText, getAllByText } = render(
    <ReactQueryTestWrapper>
      <SnapshotListModal />
    </ReactQueryTestWrapper>,
  );

  expect(getAllByText('Snapshots').length).toBeGreaterThanOrEqual(1);
  expect(getByText('View list of snapshots for a repository.')).toBeInTheDocument();
});

it('Render empty state', () => {
  (useFetchContent as jest.Mock).mockImplementation(() => ({
    data: defaultContentItemWithSnapshot,
  }));
  (useGetSnapshotList as jest.Mock).mockImplementation(() => ({
    data: {
      meta: { ...defaultMetaItem, count: 0 },
      data: [],
    },
    isLoading: false,
    isFetching: false,
  }));

  const { getByText } = render(
    <ReactQueryTestWrapper>
      <SnapshotListModal />
    </ReactQueryTestWrapper>,
  );

  expect(getByText('No snapshots')).toBeInTheDocument();
  expect(getByText('No snapshots have been taken for this repository yet.')).toBeInTheDocument();
});

it('Shows Published label when snapshot is published', () => {
  mockPartnerFeatures(true); // Only partner admins see publishing UI
  const publishedSnapshot = {
    ...defaultSnapshotItem,
    published: true,
    publish_task: { status: 'completed' },
  };
  (useFetchContent as jest.Mock).mockImplementation(() => ({
    data: { ...defaultContentItemWithSnapshot, partner: true },
  }));
  (useGetSnapshotList as jest.Mock).mockImplementation(() => ({
    data: {
      meta: defaultMetaItem,
      data: [publishedSnapshot],
    },
    isLoading: false,
    isFetching: false,
  }));

  render(
    <ReactQueryTestWrapper>
      <SnapshotListModal />
    </ReactQueryTestWrapper>,
  );

  expect(screen.getByText('Published')).toBeInTheDocument();
});

it('Shows Publishing in progress label when publish task is in progress', () => {
  mockPartnerFeatures(true);
  const publishingSnapshot = {
    ...defaultSnapshotItem,
    published: true,
    publish_task: { status: 'running' },
  };
  (useFetchContent as jest.Mock).mockImplementation(() => ({
    data: { ...defaultContentItemWithSnapshot, partner: true },
  }));
  (useGetSnapshotList as jest.Mock).mockImplementation(() => ({
    data: {
      meta: defaultMetaItem,
      data: [publishingSnapshot],
    },
    isLoading: false,
    isFetching: false,
  }));

  render(
    <ReactQueryTestWrapper>
      <SnapshotListModal />
    </ReactQueryTestWrapper>,
  );

  expect(screen.getByText('Publishing in progress')).toBeInTheDocument();
});

it('Shows no publish label when snapshot is not published', () => {
  mockPartnerFeatures(true);
  const unpublishedSnapshot = { ...defaultSnapshotItem, published: false };
  (useFetchContent as jest.Mock).mockImplementation(() => ({
    data: defaultContentItemWithSnapshot,
  }));
  (useGetSnapshotList as jest.Mock).mockImplementation(() => ({
    data: {
      meta: defaultMetaItem,
      data: [unpublishedSnapshot],
    },
    isLoading: false,
    isFetching: false,
  }));

  render(
    <ReactQueryTestWrapper>
      <SnapshotListModal />
    </ReactQueryTestWrapper>,
  );

  expect(screen.queryByText('Published')).not.toBeInTheDocument();
  expect(screen.queryByText('Publishing in progress')).not.toBeInTheDocument();
});

const mockSnapshotList = (items: SnapshotItem[], partner = true) => {
  (useFetchContent as jest.Mock).mockImplementation(() => ({
    data: { ...defaultContentItemWithSnapshot, partner },
  }));
  (useGetSnapshotList as jest.Mock).mockReturnValue({
    data: { meta: { ...defaultMetaItem, count: items.length }, data: items },
  });
};

it.each([
  { partner: false, admin: true },
  { partner: true, admin: false },
])(
  'hides publication actions in both menus (partner=$partner, admin=$admin)',
  async ({ partner, admin }) => {
    const user = userEvent.setup();
    mockPartnerFeatures(admin);
    mockSnapshotList([{ ...defaultSnapshotItem, published: true }], partner);
    render(<SnapshotListModal />, { wrapper: ReactQueryTestWrapper });

    for (const name of ['Kebab toggle', 'Actions']) {
      const toggle = screen.getByRole('button', { name });
      await user.click(toggle);
      expect(screen.getByRole('menuitem', { name: /delete/i })).toBeInTheDocument();
      expect(screen.queryByRole('menuitem', { name: /publish/i })).not.toBeInTheDocument();
      await user.click(toggle);
    }
  },
);

it('unpublishes the selected snapshot from Actions and the clicked snapshot from its row menu', async () => {
  const user = userEvent.setup();
  mockPartnerFeatures(true);
  const first = { ...defaultSnapshotItem, published: true };
  const second = { ...first, uuid: 'snap-2' };
  mockSnapshotList([first, second]);
  render(<SnapshotListModal />, { wrapper: ReactQueryTestWrapper });

  const [, firstRow, secondRow] = screen.getAllByRole('row');
  await user.click(within(secondRow).getByRole('checkbox'));
  await user.click(screen.getByRole('button', { name: 'Actions' }));
  expect(screen.queryByRole('menuitem', { name: 'Publish a snapshot' })).not.toBeInTheDocument();
  await user.click(screen.getByRole('menuitem', { name: 'Unpublish a snapshot' }));
  expect(mockNavigate).toHaveBeenLastCalledWith(
    `publish?snapshotUUID=${second.uuid}&action=unpublish`,
  );

  await user.click(within(firstRow).getByRole('button', { name: 'Kebab toggle' }));
  await user.click(screen.getByRole('menuitem', { name: 'Unpublish' }));
  expect(mockNavigate).toHaveBeenLastCalledWith(
    `publish?snapshotUUID=${first.uuid}&action=unpublish`,
  );
});

it('disables the publication action for multiple selections and switches to Publish when only the unpublished snapshot remains', async () => {
  const user = userEvent.setup();
  mockPartnerFeatures(true);
  mockSnapshotList([
    { ...defaultSnapshotItem, published: true },
    { ...defaultSnapshotItem, uuid: 'unpublished', published: false },
  ]);
  render(<SnapshotListModal />, { wrapper: ReactQueryTestWrapper });

  const [, publishedRow, unpublishedRow] = screen.getAllByRole('row');
  const actions = screen.getByRole('button', { name: 'Actions' });
  await user.click(within(publishedRow).getByRole('checkbox'));
  await user.click(within(unpublishedRow).getByRole('checkbox'));
  await user.click(actions);
  const multiple = screen.getByRole('menuitem', { name: 'More than 1 snapshot selected' });
  expect(multiple).toBeDisabled();
  expect(screen.queryByRole('menuitem', { name: /publish/i })).not.toBeInTheDocument();
  await user.click(multiple);
  expect(mockNavigate).not.toHaveBeenCalled();

  await user.click(actions);
  await user.click(within(publishedRow).getByRole('checkbox'));
  await user.click(actions);
  expect(screen.queryByRole('menuitem', { name: 'Unpublish a snapshot' })).not.toBeInTheDocument();
  await user.click(screen.getByRole('menuitem', { name: 'Publish a snapshot' }));
  expect(mockNavigate).toHaveBeenCalledWith('publish?snapshotUUID=unpublished');
});

it('keeps the toolbar toggle disabled when only one of two selected snapshots is on the current page', async () => {
  const user = userEvent.setup();
  mockPartnerFeatures(true);
  mockSnapshotList([{ ...defaultSnapshotItem, published: true }]);
  const { rerender } = render(<SnapshotListModal />, { wrapper: ReactQueryTestWrapper });
  await user.click(screen.getByRole('checkbox', { name: 'Select row 0' }));

  mockSnapshotList([{ ...defaultSnapshotItem, uuid: 'next-page', published: false }]);
  rerender(<SnapshotListModal />);
  await user.click(screen.getByRole('checkbox', { name: 'Select row 0' }));
  await user.click(screen.getByRole('button', { name: 'Actions' }));
  const toggle = screen.getByRole('menuitem', { name: 'More than 1 snapshot selected' });
  expect(toggle).toBeDisabled();
  await user.click(toggle);
  expect(mockNavigate).not.toHaveBeenCalled();
});

const inFlightCases = (['pending', 'running'] as const).flatMap((status) => [
  { status, task: 'unpublish', published: false, next: 'Publish', current: 'Unpublish' },
  { status, task: 'publish', published: true, next: 'Unpublish', current: 'Publish' },
]);

it.each(inFlightCases)(
  'shows a disabled $next in both menus while the $task task is $status',
  async ({ status, published, next, current }) => {
    const user = userEvent.setup();
    mockPartnerFeatures(true);
    mockSnapshotList([
      { ...defaultSnapshotItem, published, publish_task: { uuid: 'task', status } },
    ]);
    render(<SnapshotListModal />, { wrapper: ReactQueryTestWrapper });
    await user.click(screen.getByRole('checkbox', { name: 'Select row 0' }));

    const kebab = screen.getByRole('button', { name: 'Kebab toggle' });
    await user.click(kebab);
    expect(screen.getByRole('menuitem', { name: next })).toHaveAttribute('aria-disabled', 'true');
    expect(screen.queryByRole('menuitem', { name: current })).not.toBeInTheDocument();
    await user.click(kebab);

    await user.click(screen.getByRole('button', { name: 'Actions' }));
    expect(screen.getByRole('menuitem', { name: `${next} a snapshot` })).toBeDisabled();
    expect(
      screen.queryByRole('menuitem', { name: `${current} a snapshot` }),
    ).not.toBeInTheDocument();
  },
);

it('clears the unpublishing label and restores Publish after the task completes', async () => {
  const user = userEvent.setup();
  mockPartnerFeatures(true);
  const snapshot = { ...defaultSnapshotItem, published: false };
  mockSnapshotList([{ ...snapshot, publish_task: { uuid: 'task', status: 'pending' } }]);
  const { rerender } = render(<SnapshotListModal />, { wrapper: ReactQueryTestWrapper });
  expect(screen.getByText('Unpublishing in progress')).toBeInTheDocument();

  mockSnapshotList([{ ...snapshot, publish_task: { uuid: 'task', status: 'completed' } }]);
  rerender(<SnapshotListModal />);
  expect(screen.queryByText('Unpublishing in progress')).not.toBeInTheDocument();
  expect(screen.queryByText('Published')).not.toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Kebab toggle' }));
  expect(screen.getByRole('menuitem', { name: 'Publish' })).not.toHaveAttribute(
    'aria-disabled',
    'true',
  );
  expect(screen.queryByRole('menuitem', { name: 'Unpublish' })).not.toBeInTheDocument();
});

it('offers a row-menu retry when an unpublish task fails after the published flag was cleared', async () => {
  const user = userEvent.setup();
  mockPartnerFeatures(true);
  mockSnapshotList([
    { ...defaultSnapshotItem, published: false, publish_task: { uuid: 'task', status: 'failed' } },
  ]);
  render(<SnapshotListModal />, { wrapper: ReactQueryTestWrapper });

  await user.click(screen.getByRole('button', { name: 'Kebab toggle' }));
  await user.click(screen.getByRole('menuitem', { name: 'Unpublish' }));
  expect(mockNavigate).toHaveBeenLastCalledWith(
    `publish?snapshotUUID=${defaultSnapshotItem.uuid}&action=unpublish`,
  );
});

it.each([
  ContentOrigin.EXTERNAL,
  ContentOrigin.UPLOAD,
  ContentOrigin.REDHAT,
  ContentOrigin.COMMUNITY,
])('shows the latest snapshot config to consuming organizations for %s repositories', (origin) => {
  (useFetchContent as jest.Mock).mockImplementation(() => ({
    data: { ...defaultContentItemWithSnapshot, origin },
  }));
  (useGetSnapshotList as jest.Mock).mockImplementation(() => ({
    data: {
      meta: { ...defaultMetaItem, count: 1 },
      data: [defaultSnapshotItem],
    },
    isLoading: false,
    isFetching: false,
  }));

  render(
    <ReactQueryTestWrapper>
      <SnapshotListModal />
    </ReactQueryTestWrapper>,
  );

  // Should be visible across all repository types to consuming organizations
  expect(screen.getByTestId('latest-snapshot-config')).toHaveTextContent(
    /Configure your host with this .repo file to always use the latest content/,
  );
  expect(screen.getByRole('button', { name: 'Copy' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Download' })).toBeInTheDocument();
});
