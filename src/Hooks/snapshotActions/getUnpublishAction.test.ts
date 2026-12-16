import { SnapshotItem } from 'services/Content/ContentApi';
import { defaultSnapshotItem } from 'testingHelpers';
import { getUnpublishAction } from './getUnpublishAction';

const snapshot: SnapshotItem = { ...defaultSnapshotItem, published: true, content_counts: {} };
const row = { id: snapshot.uuid };
const route = `publish?snapshotUUID=${row.id}&action=unpublish`;

it('can unpublish the only snapshot, even with zero packages and no task metadata', () => {
  expect(getUnpublishAction([snapshot], [row], true, true)).toMatchObject({
    isDisabled: false,
    navigate: route,
  });
});

it.each([
  { rows: [row], canModify: false, canPublish: true, reason: 'no-permission' },
  { rows: [row], canModify: true, canPublish: false, reason: 'not-partner-repo-or-admin' },
  { rows: [], canModify: true, canPublish: true, reason: 'none-selected' },
  { rows: [{ id: 'off-page' }], canModify: true, canPublish: true, reason: 'none-selected' },
  {
    rows: [row, { id: 'off-page' }],
    canModify: true,
    canPublish: true,
    reason: 'multiple-selected',
  },
])('blocks $reason without a navigation target', ({ rows, canModify, canPublish, reason }) => {
  expect(getUnpublishAction([snapshot], rows, canModify, canPublish)).toMatchObject({
    isDisabled: true,
    rule: reason,
    navigate: undefined,
  });
});

it.each(['pending', 'running'] as const)('blocks both directions while a task is %s', (status) => {
  for (const published of [false, true]) {
    const item = { ...snapshot, published, publish_task: { uuid: 'task', status } };
    expect(getUnpublishAction([item], [row], true, true)).toMatchObject({
      isDisabled: true,
      rule: 'task-in-progress',
      navigate: undefined,
    });
  }
});

it.each(['failed', 'canceled'] as const)(
  'can retry a %s unpublish but not a stopped publish',
  (status) => {
    const stopped = { ...snapshot, publish_task: { uuid: 'task', status } };
    expect(getUnpublishAction([{ ...stopped, published: false }], [row], true, true).navigate).toBe(
      route,
    );
    expect(getUnpublishAction([stopped], [row], true, true).rule).toBe('not-published');
  },
);

it('cannot unpublish an unpublished snapshot, with or without a completed task', () => {
  const unpublished = { ...snapshot, published: false };
  const completed = {
    ...unpublished,
    publish_task: { uuid: 'task', status: 'completed' as const },
  };
  for (const item of [unpublished, completed]) {
    expect(getUnpublishAction([item], [row], true, true).rule).toBe('not-published');
  }
});
