import { useState } from 'react';
import {
  Dropdown,
  DropdownItem,
  DropdownList,
  MenuToggle,
  MenuToggleElement,
} from '@patternfly/react-core';
import ConditionalTooltip from 'components/ConditionalTooltip/ConditionalTooltip';
import { Action } from 'Hooks/snapshotActions/sharedActionChecks';

interface SnapshotsPrimaryActionButtonProps {
  isFetchingOrLoading: boolean;
  actions: {
    deleteAction: Action;
    publicationAction: Action;
  };
  canPublish: boolean;
}

export const SnapshotsPrimaryActionButton = ({
  actions,
  isFetchingOrLoading,
  canPublish,
}: SnapshotsPrimaryActionButtonProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const { deleteAction, publicationAction } = actions;
  const publicationValue = publicationAction.label.toLowerCase();

  return (
    <Dropdown
      isOpen={isOpen}
      onSelect={() => setIsOpen(false)}
      onOpenChange={setIsOpen}
      toggle={(toggleRef: React.Ref<MenuToggleElement>) => (
        <MenuToggle
          ref={toggleRef}
          variant='primary'
          isExpanded={isOpen}
          isDisabled={isFetchingOrLoading}
          onClick={() => setIsOpen((prev) => !prev)}
        >
          Actions
        </MenuToggle>
      )}
      ouiaId='snapshot_bulk_actions'
      shouldFocusToggleOnSelect
    >
      <DropdownList>
        <ConditionalTooltip
          key='delete-action'
          content={deleteAction.tooltip}
          show={!!deleteAction.tooltip}
        >
          <DropdownItem
            value='delete'
            ouiaId='remove_snapshots_bulk'
            isDisabled={deleteAction.isDisabled}
            onClick={deleteAction.navigate}
          >
            {deleteAction.dynamicLabel}
          </DropdownItem>
        </ConditionalTooltip>
        {canPublish && (
          <ConditionalTooltip
            content={publicationAction.tooltip}
            show={!!publicationAction.tooltip}
          >
            <DropdownItem
              value={publicationValue}
              ouiaId={`${publicationValue}_snapshot_bulk`}
              isDisabled={publicationAction.isDisabled}
              onClick={publicationAction.navigate}
            >
              {publicationAction.dynamicLabel}
            </DropdownItem>
          </ConditionalTooltip>
        )}
      </DropdownList>
    </Dropdown>
  );
};
