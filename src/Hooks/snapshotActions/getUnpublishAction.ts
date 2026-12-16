import { PUBLISH_ROUTE } from 'Routes/constants';
import { SnapshotItem } from 'services/Content/ContentApi';
import {
  hasInProgressTask,
  hasStoppedTask,
  IN_PROGRESS_TASK,
  isSnapshotEffectivelyPublished,
  NO_PERMISSION,
  NOT_PARTNER_ADMIN,
} from './sharedActionChecks';

const tooltips = {
  'no-permission': NO_PERMISSION,
  'not-partner-repo-or-admin': NOT_PARTNER_ADMIN,
  'none-selected': 'Select one snapshot on this page to unpublish',
  'multiple-selected': 'Can unpublish only one snapshot at a time',
  'task-in-progress': IN_PROGRESS_TASK,
  'not-published': 'Select a published snapshot to unpublish',
  'passed-all-checks': '',
};

// The API sets published=false before the task restores the content guard.
export const canRetryUnpublish = (snapshot: SnapshotItem) =>
  snapshot.published === false && hasStoppedTask(snapshot);

function getUnpublishRule(
  snapshot: SnapshotItem | undefined,
  selectedCount: number,
  canModify: boolean,
  canPublish: boolean,
): keyof typeof tooltips {
  if (!canModify) return 'no-permission';
  if (!canPublish) return 'not-partner-repo-or-admin';
  if (selectedCount > 1) return 'multiple-selected';
  if (!snapshot) return 'none-selected';
  if (hasInProgressTask(snapshot)) return 'task-in-progress';
  if (!isSnapshotEffectivelyPublished(snapshot) && !canRetryUnpublish(snapshot))
    return 'not-published';
  return 'passed-all-checks';
}

export function getUnpublishAction(
  snapshotsList: SnapshotItem[],
  selectedRows: { id: string }[],
  canModify: boolean,
  canPublish: boolean,
) {
  const snapshot =
    selectedRows.length === 1
      ? snapshotsList.find(({ uuid }) => uuid === selectedRows[0].id)
      : undefined;
  const rule = getUnpublishRule(snapshot, selectedRows.length, canModify, canPublish);
  const isDisabled = rule !== 'passed-all-checks';
  return {
    labelBasic: 'Unpublish',
    isDisabled,
    rule,
    tooltip: tooltips[rule],
    navigate:
      !isDisabled && snapshot
        ? `${PUBLISH_ROUTE}?snapshotUUID=${snapshot.uuid}&action=unpublish`
        : undefined,
  };
}
