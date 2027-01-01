import { fireEvent, waitFor, screen } from '@testing-library/react';
import fetchMock from 'fetch-mock';
import { renderWithWrapper } from 'utils/tests';
import RemoveDialog from './RemoveDialog';
import { EpisodeContainer, useRemoveEpisode } from './hooks/episodes';
import { ShowContainer, useRemoveShow } from './hooks/shows';

describe('plugins/series/RemoveDialog', () => {
  describe.each`
    name         | path               | useRemove                       | Provider
    ${'Show'}    | ${'/1'}            | ${() => useRemoveShow(1)}       | ${ShowContainer.Provider}
    ${'Episode'} | ${'/1/episodes/1'} | ${() => useRemoveEpisode(1, 1)} | ${EpisodeContainer.Provider}
  `('$name', ({ name, path, Provider, useRemove }) => {
    const TestRemoveDialog = props => {
      const [state, request] = useRemove();

      return <RemoveDialog {...props} state={state} request={request} />;
    };

    beforeEach(() => {
      fetchMock.delete(`/api/series${path}`, 200).catch();
    });
    afterEach(() => {
      fetchMock.reset();
    });

    const handleClose = jest.fn();
    const component = (
      <Provider>
        <TestRemoveDialog open onClose={handleClose} name={name} />
      </Provider>
    );

    it('should find dialog when open', () => {
      renderWithWrapper(component);

      expect(screen.getByRole('dialog')).toBeInTheDocument();
    });

    it('should not find dialog when closed', () => {
      renderWithWrapper(
        <Provider>
          <TestRemoveDialog onClose={handleClose} name={name} />,
        </Provider>,
      );

      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('should call request and close when pressing remove', async () => {
      renderWithWrapper(component);

      const submitButton = screen.getByRole('button', { name: 'Remove' });

      fireEvent.click(submitButton);
      await waitFor(() => {
        expect(fetchMock.called(`/api/series${path}`)).toBeTrue();
        expect(handleClose).toHaveBeenCalled();
      });
    });

    it('should only call close when pressing cancel', async () => {
      renderWithWrapper(component);

      const submitButton = screen.getByRole('button', { name: 'Cancel' });

      fireEvent.click(submitButton);
      await waitFor(() => {
        expect(fetchMock.called(`/api/series${path}`)).toBeFalse();
        expect(handleClose).toHaveBeenCalled();
      });
    });
  });
});
