import React, { FC, useEffect } from 'react';
import { useContainer } from 'unstated-next';
import { render, fireEvent, waitFor, screen } from '@testing-library/react';
import { BaseProviders } from 'utils/tests';
import fetchMock from 'fetch-mock';
import { PendingListContainer } from 'plugins/lists/pending/hooks';
import { EntryListContainer } from 'plugins/lists/entry/hooks';
import { MovieListContainer } from 'plugins/lists/movies/hooks';
import AddListDialog from './AddListDialog';
import { ListContainer, actions } from '../hooks/list';

const TestAddListDialog: typeof AddListDialog = props => {
  const [, dispatch] = useContainer(ListContainer);

  useEffect(() => {
    dispatch(actions.selectList(1));
  }, [dispatch]);

  return <AddListDialog {...props} />;
};

describe('plugins/lists/base/AddFab/AddListDialog', () => {
  describe.each`
    name         | prefix            | Provider
    ${'pending'} | ${'pending_list'} | ${PendingListContainer.Provider}
    ${'entry'}   | ${'entry_list'}   | ${EntryListContainer.Provider}
    ${'movie'}   | ${'movie_list'}   | ${MovieListContainer.Provider}
  `('$name', ({ prefix, Provider }) => {
    const wrapper: FC<{ children?: React.ReactNode }> = ({ children }) => (
      <BaseProviders>
        <Provider>
          <ListContainer.Provider>{children}</ListContainer.Provider>
        </Provider>
      </BaseProviders>
    );
    beforeEach(() => {
      fetchMock.post(`/api/${prefix}`, {}).catch();
    });

    afterEach(() => {
      fetchMock.reset();
    });

    const handleClose = jest.fn();
    const component = <TestAddListDialog open onClose={handleClose} />;

    it('should find dialog when open', () => {
      render(component, { wrapper });

      expect(screen.getByRole('dialog')).toBeInTheDocument();
    });

    it('should not find dialog when closed', () => {
      render(<TestAddListDialog onClose={handleClose} />, { wrapper });

      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('should call fetch when pressing add', async () => {
      render(component, { wrapper });

      const submitButton = screen.getByRole('button', { name: 'Add' });

      fireEvent.click(submitButton);
      await waitFor(() => {
        expect(fetchMock.called(`/api/${prefix}`)).toBeTrue();
        expect(handleClose).toHaveBeenCalled();
      });
    });

    it('should call close when pressing cancel', () => {
      render(component, { wrapper });

      const cancelButton = screen.getByRole('button', { name: 'Cancel' });

      fireEvent.click(cancelButton);
      expect(fetchMock.called(`/api/${prefix}`)).toBeFalse();
      expect(handleClose).toHaveBeenCalled();
    });
  });
});
