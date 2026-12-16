import { useCallback, useMemo } from 'react';
import { ActionsColumn, IAction } from '@patternfly/react-table';
import { NavigateFunction } from 'react-router-dom';
import { SnapshotItem } from 'services/Content/ContentApi';
import { getDeleteAction, getDynamicDeleteLabel } from 'Hooks/snapshotActions/getDeleteAction';
import { Action, isSnapshotEffectivelyPublished } from 'Hooks/snapshotActions/sharedActionChecks';
import { getDynamicPublishLabel, getPublishAction } from 'Hooks/snapshotActions/getPublishAction';
import { canRetryUnpublish, getUnpublishAction } from 'Hooks/snapshotActions/getUnpublishAction';

type SnapshotAction = {
  labelBasic: string;
  isDisabled: boolean;
  tooltip: string;
  navigate?: string;
};

const toMenuAction = (action: SnapshotAction, navigate: NavigateFunction) => ({
  label: action.labelBasic,
  isDisabled: action.isDisabled,
  tooltip: action.tooltip,
  navigate: () => {
    if (!action.isDisabled && action.navigate) navigate(action.navigate);
  },
});

// While publish or unpublish action is in-flight, the menu shows the next available action (disabled) during the task
// "Unpublish" while publishing and "Publish" while unpublishing
const shouldShowUnpublish = (snapshot: SnapshotItem) =>
  isSnapshotEffectivelyPublished(snapshot) || canRetryUnpublish(snapshot);

const multipleSnapshotsSelectedAction: Action = {
  label: 'Publish',
  dynamicLabel: getDynamicPublishLabel('multiple-selected'),
  isDisabled: true,
  tooltip: 'Select only one snapshot to publish or unpublish',
  navigate: () => undefined,
};

export const useSnapshotTableActions = ({
  snapshotsList,
  selectedRows,
  canModify,
  canPublish,
  navigate,
  count,
  isRepositoryReadOnly,
}) => {
  const deleteActionPrimaryButton = useMemo(() => {
    const deleteAction = getDeleteAction(snapshotsList, selectedRows, canModify, count);
    const dynamicLabel = getDynamicDeleteLabel(deleteAction.rule, selectedRows.length);
    return {
      ...toMenuAction(deleteAction, navigate),
      dynamicLabel,
    };
  }, [snapshotsList, selectedRows, canModify, count, navigate]);

  const publishActionPrimaryButton = useMemo(() => {
    const publishAction = getPublishAction(snapshotsList, selectedRows, canModify, canPublish);
    const dynamicLabel = getDynamicPublishLabel(publishAction.rule);
    return {
      ...toMenuAction(publishAction, navigate),
      dynamicLabel,
    };
  }, [snapshotsList, selectedRows, canModify, canPublish, navigate]);

  const unpublishActionPrimaryButton = useMemo(() => {
    const action = getUnpublishAction(snapshotsList, selectedRows, canModify, canPublish);
    return { ...toMenuAction(action, navigate), dynamicLabel: 'Unpublish a snapshot' };
  }, [snapshotsList, selectedRows, canModify, canPublish, navigate]);

  const getPublicationToggleAction = useCallback((): Action => {
    // Selected rows can span pages; snapshotsList contains only the current page.
    if (selectedRows.length > 1) return multipleSnapshotsSelectedAction;

    const snapshot = snapshotsList.find((item: SnapshotItem) => item.uuid === selectedRows[0]?.id);
    return snapshot && shouldShowUnpublish(snapshot)
      ? unpublishActionPrimaryButton
      : publishActionPrimaryButton;
  }, [selectedRows, snapshotsList, publishActionPrimaryButton, unpublishActionPrimaryButton]);

  const rowActions = useCallback(
    (snapshot: SnapshotItem): IAction[] => {
      if (isRepositoryReadOnly) return [];

      const publishActionBase = getPublishAction(
        [snapshot],
        [{ id: snapshot.uuid }],
        canModify,
        canPublish,
      );

      const unpublishActionBase = getUnpublishAction(
        [snapshot],
        [{ id: snapshot.uuid }],
        canModify,
        canPublish,
      );

      const deleteActionBase = getDeleteAction(
        [snapshot],
        [{ id: snapshot.uuid }],
        canModify,
        count,
      );

      const deleteAction: IAction = {
        isAriaDisabled: deleteActionBase.isDisabled,
        tooltipProps: deleteActionBase.tooltip ? { content: deleteActionBase.tooltip } : undefined,
        title: deleteActionBase.labelBasic,
        onClick: () => navigate(deleteActionBase.navigate),
      };

      const publishAction: IAction = {
        isAriaDisabled: publishActionBase.isDisabled,
        tooltipProps: publishActionBase.tooltip
          ? { content: publishActionBase.tooltip }
          : undefined,
        title: publishActionBase.labelBasic,
        onClick: () => navigate(publishActionBase.navigate),
      };

      const unpublishAction: IAction = {
        isAriaDisabled: unpublishActionBase.isDisabled,
        tooltipProps: unpublishActionBase.tooltip
          ? { content: unpublishActionBase.tooltip }
          : undefined,
        title: unpublishActionBase.labelBasic,
        onClick: () => navigate(unpublishActionBase.navigate),
      };

      return canPublish
        ? shouldShowUnpublish(snapshot)
          ? [deleteAction, unpublishAction]
          : [deleteAction, publishAction]
        : [deleteAction];
    },
    [isRepositoryReadOnly, count, navigate, canPublish, canModify],
  );

  const kebab = useCallback(
    (snapshot: SnapshotItem) => {
      if (isRepositoryReadOnly) return [];
      return [
        {
          cell: <ActionsColumn items={rowActions(snapshot)} />,
          props: { isActionCell: true },
        },
      ];
    },
    [isRepositoryReadOnly, rowActions],
  );

  return {
    publicationAction: getPublicationToggleAction(),
    deleteActionPrimaryButton,
    kebab,
  };
};
