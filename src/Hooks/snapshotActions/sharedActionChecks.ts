import { SnapshotItem } from 'services/Content/ContentApi';

export type PublishRule = { reason: string; isDisabled: boolean };
export type Action = {
  label: string;
  dynamicLabel: string;
  isDisabled: boolean;
  tooltip?: string;
  navigate: () => void;
};

export const NO_PERMISSION = 'You do not have the required permissions to perform this action';
export const IN_PROGRESS_TASK = 'A task is in progress for this snapshot. Wait until it finishes';
export const NOT_PARTNER_ADMIN = 'This is not a partner repository or you do not have admin rights';

export const hasStoppedTask = (snapshot: SnapshotItem) =>
  snapshot.publish_task?.status === 'failed' || snapshot.publish_task?.status === 'canceled';

export const isSnapshotEffectivelyPublished = (snapshot: SnapshotItem) =>
  !!snapshot.published && !hasStoppedTask(snapshot);

export const hasInProgressTask = (snapshot: SnapshotItem) =>
  snapshot.publish_task?.status === 'pending' || snapshot.publish_task?.status === 'running';
