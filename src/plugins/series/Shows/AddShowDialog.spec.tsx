import { fireEvent, waitFor, screen } from '@testing-library/react';
import { renderWithWrapper } from 'utils/tests';
import fetchMock from 'fetch-mock';
import AddShowDialog from './AddShowDialog';
import { Show } from '../types';
import { ShowContainer } from '../hooks/shows';

const TestAddShowDialog: typeof AddShowDialog = props => {
  return (
    <ShowContainer.Provider>
      <AddShowDialog {...props} />
    </ShowContainer.Provider>
  );
};

describe('plugins/series/Shows/AddShowDialog', () => {
  const show: Show = {
    name: 'show 1',
    id: 2,
    alternateNames: [],
    inTasks: ['task 1'],
  };
  beforeEach(() => {
    fetchMock.post('/api/series', show).catch();
  });

  afterEach(() => {
    fetchMock.reset();
  });

  const handleClose = jest.fn();
  const component = <TestAddShowDialog open onClose={handleClose} />;

  it('should find dialog when open', () => {
    renderWithWrapper(component);

    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('should not find dialog when closed', () => {
    renderWithWrapper(<TestAddShowDialog onClose={handleClose} />);

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('should call fetch when pressing add', async () => {
    renderWithWrapper(component);

    const submitButton = screen.getByRole('button', { name: 'Add' });

    fireEvent.click(submitButton);
    await waitFor(() => {
      expect(fetchMock.called('/api/series')).toBeTrue();
      expect(handleClose).toHaveBeenCalled();
    });
  });

  it('should call close when pressing cancel', () => {
    renderWithWrapper(component);

    const cancelButton = screen.getByRole('button', { name: 'Cancel' });

    fireEvent.click(cancelButton);
    expect(fetchMock.called('/api/series')).toBeFalse();
    expect(handleClose).toHaveBeenCalled();
  });
});
