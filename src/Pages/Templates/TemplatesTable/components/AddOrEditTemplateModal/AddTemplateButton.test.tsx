import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AddTemplateButton } from './AddTemplateButton';
import { defaultTemplateItem } from 'testingHelpers';

const mockGoToPrevStep = jest.fn();
const mockNavigate = jest.fn();
const mockOnClose = jest.fn();
const mockAdd = jest.fn();

jest.mock('@patternfly/react-core', () => {
  const actual = jest.requireActual('@patternfly/react-core');
  return {
    ...actual,
    useWizardContext: () => ({ goToPrevStep: mockGoToPrevStep }),
  };
});

jest.mock('Hooks/useRootPath', () => () => '/app');

jest.mock('react-router-dom', () => ({
  useNavigate: () => mockNavigate,
}));

describe('AddTemplateButton', () => {
  beforeEach(() => {
    mockGoToPrevStep.mockClear();
    mockNavigate.mockClear();
    mockOnClose.mockClear();
    mockAdd.mockReset();
    mockAdd.mockResolvedValue(defaultTemplateItem);
  });

  it('calls onClose when Cancel is clicked', async () => {
    const user = userEvent.setup();

    render(<AddTemplateButton isAdding={false} add={mockAdd} onClose={mockOnClose} />);

    await user.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(mockOnClose).toHaveBeenCalledTimes(1);
    expect(mockAdd).not.toHaveBeenCalled();
  });

  it('disables Cancel while template creation is pending', () => {
    render(<AddTemplateButton isAdding add={mockAdd} onClose={mockOnClose} />);

    expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled();
  });

  it('calls goToPrevStep when Back is clicked', async () => {
    const user = userEvent.setup();

    render(<AddTemplateButton isAdding={false} add={mockAdd} onClose={mockOnClose} />);

    await user.click(screen.getByRole('button', { name: 'Back' }));

    expect(mockGoToPrevStep).toHaveBeenCalledTimes(1);
  });
});
