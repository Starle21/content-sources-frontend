import {
  Bullseye,
  Modal,
  ModalVariant,
  Spinner,
  Wizard,
  WizardFooterWrapper,
  WizardHeader,
  WizardStep,
  useWizardContext,
} from '@patternfly/react-core';

import { useNavigate, useSearchParams, useLocation } from 'react-router-dom';
import { useCreateTemplateQuery, useEditTemplateQuery } from 'services/Templates/TemplateQueries';
import {
  AddOrEditTemplateContextProvider,
  useAddOrEditTemplateContext,
} from './AddOrEditTemplateContext';
import RedHatRepositoriesStep from './steps/RedHatRepositoriesStep';
import CustomRepositoriesStep from './steps/CustomRepositoriesStep';
import { TemplateRequest } from 'services/Templates/TemplateApi';

import SetUpDateStep from './steps/SetUpDateStep';
import DetailStep from './steps/DetailStep';
import ReviewStep from './steps/ReviewStep';
import { formatTemplateDate } from 'helpers';
import { isEmpty } from 'lodash';
import { createUseStyles } from 'react-jss';
import { useEffect, useRef } from 'react';
import { AddTemplateButton } from './AddTemplateButton';
import useRootPath from 'Hooks/useRootPath';
import { TEMPLATES_ROUTE } from 'Routes/constants';
import OSAndArchitectureStep from './steps/OSAndArchitectureStep';

const useStyles = createUseStyles({
  minHeightForSpinner: {
    minHeight: '60vh',
  },
});

const DEFAULT_STEP_ID = 'os-and-architecture';
const DEFAULT_STEP_INDEX = 2;

const stepIdToIndex: Record<string, number> = {
  [DEFAULT_STEP_ID]: DEFAULT_STEP_INDEX,
  'redhat-repositories': 3,
  'custom-repositories': 4,
  'set-up-date': 5,
  detail: 6,
  review: 7,
};

/** Component to sync URL with wizard state (must be inside Wizard). */
const WizardUrlSync = ({ onCancel }: { onCancel: () => void }) => {
  const { goToStepById, activeStep } = useWizardContext();
  const [urlSearchParams] = useSearchParams();

  const tabParam = urlSearchParams.get('tab');

  useEffect(() => {
    if (tabParam && tabParam !== activeStep?.id) {
      if (stepIdToIndex[tabParam]) {
        goToStepById(tabParam);
      } else if (tabParam === DEFAULT_STEP_ID) {
        goToStepById(DEFAULT_STEP_ID);
      } else {
        onCancel();
      }
    }
  }, [tabParam, activeStep?.id, goToStepById, onCancel]);

  return null;
};

const AddOrEditTemplateBase = () => {
  const classes = useStyles();
  const navigate = useNavigate();
  const location = useLocation();
  const rootPath = useRootPath();
  const [urlSearchParams, setUrlSearchParams] = useSearchParams();

  // Store the original 'from' value on mount (before step navigation changes location.state)
  const fromRef = useRef(location.state?.from);

  const {
    isEdit,
    isCopy,
    templateRequest,
    hasInvalidSteps,
    editUUID,
    isSourceTemplateReady,
    isNameTaken,
  } = useAddOrEditTemplateContext();

  // useSafeUUIDParam in AddOrEditTemplateContext already validates the UUID
  // If in edit mode and UUID is invalid, it will be an empty string
  if ((isEdit || isCopy) && !editUUID) throw new Error('UUID is invalid');

  const tabParam = urlSearchParams.get('tab');
  const initialIndex =
    tabParam && stepIdToIndex[tabParam]
      ? stepIdToIndex[tabParam]
      : isCopy
        ? stepIdToIndex['detail']
        : DEFAULT_STEP_INDEX;

  useEffect(() => {
    if (!urlSearchParams.get('tab')) {
      setUrlSearchParams({ tab: isCopy ? 'detail' : DEFAULT_STEP_ID }, { replace: true });
    }
  }, []);

  const { queryClient } = useAddOrEditTemplateContext();

  const onCancel = () => {
    if (fromRef.current === 'table') {
      navigate(`${rootPath}/${TEMPLATES_ROUTE}`);
    } else if ((isEdit || isCopy) && editUUID) {
      navigate(`${rootPath}/${TEMPLATES_ROUTE}/${editUUID}`);
    } else {
      navigate(`${rootPath}/${TEMPLATES_ROUTE}`);
    }
  };

  const { mutateAsync: addTemplate, isPending: isAdding } = useCreateTemplateQuery(queryClient, {
    ...(templateRequest as TemplateRequest),
    date: templateRequest.use_latest ? null : formatTemplateDate(templateRequest.date || ''),
  });

  const { mutateAsync: editTemplate, isPending: isEditing } = useEditTemplateQuery(queryClient, {
    uuid: editUUID as string,
    ...(templateRequest as TemplateRequest),
    date: templateRequest.use_latest ? null : formatTemplateDate(templateRequest.date || ''),
  });

  // Header X cannot be disabled; hide it and ignore close while a create/edit is in flight.
  const isSubmitting = isAdding || isEditing;
  const handleClose = () => {
    if (isSubmitting) return;
    onCancel();
  };

  const sharedFooterProps = {
    nextButtonProps: { ouiaId: 'wizard-next-btn' },
    backButtonProps: { ouiaId: 'wizard-back-btn' },
    cancelButtonProps: { ouiaId: 'wizard-cancel-btn', isDisabled: isSubmitting },
  };

  return (
    <Modal
      ouiaId={`${isEdit ? 'edit' : 'add'}_template_modal`}
      aria-label={`${isEdit ? 'edit' : 'add'} template modal`}
      aria-describedby='edit-add-template-modal-wizard-description'
      variant={ModalVariant.large}
      isOpen
      onClose={isEdit && isEmpty(templateRequest) ? handleClose : undefined}
      disableFocusTrap
    >
      {(isEdit || isCopy) && isEmpty(templateRequest) ? (
        <Bullseye className={classes.minHeightForSpinner}>
          <Spinner size='xl' />
        </Bullseye>
      ) : (
        <Wizard
          header={
            <>
              <WizardUrlSync onCancel={handleClose} />
              <WizardHeader
                title={`${isEdit ? 'Edit' : 'Create'} content template`}
                titleId={`${isEdit ? 'edit' : 'create'}_content_template`}
                data-ouia-component-id={`${isEdit ? 'edit' : 'create'}_content_template`}
                description='Prepare for your next patching cycle with a content template.'
                descriptionId='edit-add-template-modal-wizard-description'
                onClose={handleClose}
                isCloseHidden={isSubmitting}
                closeButtonAriaLabel={`close_${isEdit ? 'edit' : 'create'}_content_template`}
              />
            </>
          }
          onClose={handleClose}
          startIndex={initialIndex}
          onStepChange={(_, currentStep) => {
            setUrlSearchParams({ tab: String(currentStep.id) });
          }}
        >
          <WizardStep
            name='Content'
            id='content'
            isExpandable
            steps={[
              <WizardStep
                name='OS and architecture'
                id={DEFAULT_STEP_ID}
                key='os-and-architecture-key'
                footer={{ ...sharedFooterProps, isNextDisabled: hasInvalidSteps(1) }}
              >
                {(isEdit || isCopy) && !isSourceTemplateReady ? (
                  <Bullseye>
                    <Spinner size='xl' />
                  </Bullseye>
                ) : (
                  <OSAndArchitectureStep />
                )}
              </WizardStep>,
              <WizardStep
                isDisabled={hasInvalidSteps(1)}
                name='Red Hat repositories'
                id='redhat-repositories'
                key='redhat-repositories-key'
                footer={{ ...sharedFooterProps, isNextDisabled: hasInvalidSteps(2) }}
              >
                <RedHatRepositoriesStep />
              </WizardStep>,
              <WizardStep
                isDisabled={hasInvalidSteps(2)}
                name='Other repositories'
                id='custom-repositories'
                key='custom-repositories-key'
                footer={{ ...sharedFooterProps, isNextDisabled: hasInvalidSteps(3) }}
              >
                <CustomRepositoriesStep />
              </WizardStep>,
            ]}
          />
          <WizardStep
            name='Set up date'
            id='set-up-date'
            isDisabled={hasInvalidSteps(3)}
            footer={{ ...sharedFooterProps, isNextDisabled: hasInvalidSteps(4) }}
          >
            <SetUpDateStep />
          </WizardStep>
          {/* <WizardStep name='Systems (optional)' id='systems' /> */}
          <WizardStep
            isDisabled={hasInvalidSteps(4)}
            footer={{ ...sharedFooterProps, isNextDisabled: hasInvalidSteps(5) }}
            name='Detail'
            id='detail'
            status={isSourceTemplateReady && isNameTaken ? 'error' : 'default'}
          >
            {(isEdit || isCopy) && !isSourceTemplateReady ? (
              <Bullseye>
                <Spinner size='xl' />
              </Bullseye>
            ) : (
              <DetailStep />
            )}
          </WizardStep>
          <WizardStep
            isDisabled={hasInvalidSteps(5)}
            name='Review'
            id='review'
            footer={
              isEdit ? (
                {
                  ...sharedFooterProps,
                  nextButtonProps: { ouiaId: 'wizard-edit-btn' },
                  nextButtonText: 'Confirm changes',
                  onNext: () => editTemplate().then(() => onCancel()),
                  isNextDisabled: isEditing,
                }
              ) : (
                <WizardFooterWrapper>
                  <AddTemplateButton isAdding={isAdding} onClose={onCancel} add={addTemplate} />
                </WizardFooterWrapper>
              )
            }
          >
            <ReviewStep />
          </WizardStep>
        </Wizard>
      )}
    </Modal>
  );
};

// Wrap the modal with the provider
export function AddOrEditTemplateModal() {
  return (
    <AddOrEditTemplateContextProvider>
      <AddOrEditTemplateBase />
    </AddOrEditTemplateContextProvider>
  );
}
