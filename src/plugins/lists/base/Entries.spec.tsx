import { FC } from 'react';
import { cleanup, fireEvent, screen, within, getNodeText, waitFor } from '@testing-library/react';
import fetchMock from 'fetch-mock';
import { renderWithWrapper } from 'utils/tests';
import AppBar from 'core/layout/AppBar';
import { TaskContainer } from 'plugins/tasks/hooks';
import Entries from './Entries';
import { ListContainer } from './hooks/list';
import { PendingListContainer } from '../pending/hooks';
import { EntryListContainer } from '../entry/hooks';
import { MovieListContainer } from '../movies/hooks';

describe('plugins/lists/base/entries', () => {
  describe.each`
    name         | prefix            | itemPrefix   | Provider
    ${'pending'} | ${'pending_list'} | ${'entries'} | ${PendingListContainer.Provider}
    ${'entry'}   | ${'entry_list'}   | ${'entries'} | ${EntryListContainer.Provider}
    ${'movie'}   | ${'movie_list'}   | ${'movies'}  | ${MovieListContainer.Provider}
  `('$name', ({ prefix, Provider, itemPrefix }) => {
    const TestEntries: FC = () => {
      return (
        <TaskContainer.Provider>
          <AppBar toggleSidebar={jest.fn()} />
          <Provider>
            <ListContainer.Provider>
              <Entries />
            </ListContainer.Provider>
          </Provider>
        </TaskContainer.Provider>
      );
    };

    beforeEach(() => {
      fetchMock
        .get(`/api/${prefix}`, [
          {
            id: 1,
            name: 'List 1',
            addedOn: new Date().toISOString(),
          },
          {
            id: 2,
            name: 'List 2',
            addedOn: new Date().toISOString(),
          },
        ])
        .get(`glob:/api/${prefix}/*/${itemPrefix}?*`, [])
        .get('/api/tasks', [])
        .catch();
    });

    afterEach(() => {
      cleanup();
      fetchMock.reset();
    });

    describe('tabs', () => {
      it('should render tab list', async () => {
        const { getByRole } = renderWithWrapper(<TestEntries />);
        const tablist = getByRole('tablist');
        const tabs = await within(tablist).findAllByRole('tab');
        expect(tabs).toHaveLength(2);

        expect(fetchMock.called(`glob:/api/${prefix}/1/${itemPrefix}?*`)).toBeTrue();
        expect(tabs[0]).toHaveAttribute('aria-selected', 'true');
        expect(tabs[0]).toHaveTextContent('List 1');
        expect(tabs[1]).toHaveAttribute('aria-selected', 'false');
        expect(tabs[1]).toHaveTextContent('List 2');
      });

      it('should allow selecting a tab', async () => {
        const { getByRole } = renderWithWrapper(<TestEntries />);
        const tablist = getByRole('tablist');
        const tabs = await within(tablist).findAllByRole('tab');
        fireEvent.click(tabs[1]);
        expect(tabs[0]).toHaveAttribute('aria-selected', 'false');
        expect(tabs[1]).toHaveAttribute('aria-selected', 'true');
        expect(fetchMock.called(`glob:/api/${prefix}/2/${itemPrefix}?*`)).toBeTrue();
      });

      it('should open add list dialog when pressing add list button', async () => {
        const { getByLabelText, findByRole } = renderWithWrapper(<TestEntries />);
        fireEvent.click(getByLabelText('Add List'));
        const dialog = await findByRole('dialog');
        expect(dialog).toHaveTextContent('Add New List');
      });
    });

    describe('AddFab', () => {
      it('should open add entry dialog when pressing the fab', async () => {
        const { getByLabelText, findByRole } = renderWithWrapper(<TestEntries />);
        fireEvent.click(getByLabelText('Add'));
        const dialog = await findByRole('dialog');
        expect(dialog).toHaveTextContent('Add New Entry');
      });
    });

    describe('removing', () => {
      const mockEntries = (idsByList: Record<number, number[]>) =>
        fetchMock.get(
          `glob:/api/${prefix}/*/${itemPrefix}?*`,
          (url: string) => {
            const ids = idsByList[Number(url.split('/')[3])];
            return {
              body: ids.map(id => {
                const entry = { title: `Entry ${id}`, original_url: '', quality: '' };
                return { ...entry, id, added_on: '', entry, movies_list_ids: [] };
              }),
              headers: { 'total-count': `${ids.length}` },
            };
          },
          { overwriteRoutes: true },
        );
      const confirmRemove = async () => {
        const dialog = within(await screen.findByRole('dialog'));
        fireEvent.click(dialog.getByRole('button', { name: 'Remove' }));
      };

      // The cards are toggled when pressed
      const cards = () => screen.queryAllByRole('button', { pressed: false });

      it('should lower the total by the number of removed entries', async () => {
        mockEntries({ 1: [1, 2, 3] });
        fetchMock.delete(`/api/${prefix}/1/${itemPrefix}/batch`, 204);
        renderWithWrapper(<TestEntries />);

        await waitFor(() => expect(cards()).toHaveLength(3));
        cards()
          .slice(1)
          .forEach(card => fireEvent.click(card));
        fireEvent.click(await screen.findByLabelText('view more'));
        fireEvent.click(await screen.findByRole('menuitem', { name: /Remove All/ }));
        await confirmRemove();

        expect(await screen.findByText('1–1 of 1')).toBeInTheDocument();
        // Hidden from the roles until the dialog has closed
        await waitFor(() => expect(cards()).toHaveLength(1));
      });

      it('should select a remaining list, and clear the entries after the last one', async () => {
        mockEntries({ 1: [1], 2: [2, 3] });
        fetchMock.delete(`glob:/api/${prefix}/*`, {});
        renderWithWrapper(<TestEntries />);
        await waitFor(() => expect(cards()).toHaveLength(1));

        fireEvent.click(screen.getByLabelText('Remove List'));
        await confirmRemove();
        await waitFor(() => expect(cards()).toHaveLength(2));
        await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
        expect(screen.getByRole('tab')).toHaveTextContent('List 2');
        expect(screen.getByRole('tab')).toHaveAttribute('aria-selected', 'true');

        fireEvent.click(screen.getByLabelText('Remove List'));
        await confirmRemove();
        await waitFor(() => expect(cards()).toHaveLength(0));
      });
    });

    describe('EntryListHeader', () => {
      it('should open a dialog when pressing remove list button', () => {
        const { getByLabelText, queryByRole } = renderWithWrapper(<TestEntries />);
        const removeListButton = getByLabelText('Remove List');
        fireEvent.click(removeListButton);
        expect(queryByRole('dialog')).toBeInTheDocument();
      });

      it('should change order when changing the value', async () => {
        const { findAllByRole, getByLabelText } = renderWithWrapper(<TestEntries />);
        const dropdown = getByLabelText('Order');

        fireEvent.mouseDown(dropdown);
        const options = await findAllByRole('option');

        expect(options).toHaveLength(2);
        expect(dropdown).toHaveTextContent(getNodeText(options[0]));
        fireEvent.click(options[1]);
        expect(dropdown).toHaveTextContent(getNodeText(options[1]));
        await waitFor(() =>
          expect(
            fetchMock.called(
              `glob:/api/${prefix}/1/${itemPrefix}?*order=${options[1].getAttribute(
                'data-value',
              )}*`,
            ),
          ).toBeTrue(),
        );
      });

      it('should change sortBy when changing the value', async () => {
        const { findAllByRole, getByLabelText } = renderWithWrapper(<TestEntries />);
        const dropdown = getByLabelText('Sort By');

        fireEvent.mouseDown(dropdown);
        const options = await findAllByRole('option');

        expect(dropdown).toHaveTextContent(getNodeText(options[0]));
        fireEvent.click(options[1]);
        expect(dropdown).toHaveTextContent(getNodeText(options[1]));
        await waitFor(() =>
          expect(
            fetchMock.called(
              `glob:/api/${prefix}/1/${itemPrefix}?*sort_by=${options[1].getAttribute(
                'data-value',
              )}*`,
            ),
          ).toBeTrue(),
        );
      });
    });
  });
});
