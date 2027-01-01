import { FC } from 'react';
import { fireEvent, within, getNodeText, waitFor, screen } from '@testing-library/react';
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
      fetchMock.reset();
    });

    describe('tabs', () => {
      it('should render tab list', async () => {
        renderWithWrapper(<TestEntries />);
        const tablist = screen.getByRole('tablist');
        const tabs = await within(tablist).findAllByRole('tab');
        expect(tabs).toHaveLength(2);

        expect(fetchMock.called(`glob:/api/${prefix}/1/${itemPrefix}?*`)).toBeTrue();
        expect(tabs[0]).toHaveAttribute('aria-selected', 'true');
        expect(tabs[0]).toHaveTextContent('List 1');
        expect(tabs[1]).toHaveAttribute('aria-selected', 'false');
        expect(tabs[1]).toHaveTextContent('List 2');
      });

      it('should allow selecting a tab', async () => {
        renderWithWrapper(<TestEntries />);
        const tablist = screen.getByRole('tablist');
        const tabs = await within(tablist).findAllByRole('tab');
        fireEvent.click(tabs[1]);
        expect(tabs[0]).toHaveAttribute('aria-selected', 'false');
        expect(tabs[1]).toHaveAttribute('aria-selected', 'true');
        expect(fetchMock.called(`glob:/api/${prefix}/2/${itemPrefix}?*`)).toBeTrue();
      });

      it('should open add list dialog when pressing add list button', async () => {
        renderWithWrapper(<TestEntries />);
        fireEvent.click(screen.getByLabelText('Add List'));
        const dialog = await screen.findByRole('dialog');
        expect(dialog).toHaveTextContent('Add New List');
      });
    });

    describe('AddFab', () => {
      it('should open add entry dialog when pressing the fab', async () => {
        renderWithWrapper(<TestEntries />);
        fireEvent.click(screen.getByLabelText('Add'));
        const dialog = await screen.findByRole('dialog');
        expect(dialog).toHaveTextContent('Add New Entry');
      });
    });

    describe('EntryListHeader', () => {
      it('should open a dialog when pressing remove list button', () => {
        renderWithWrapper(<TestEntries />);
        const removeListButton = screen.getByLabelText('Remove List');
        fireEvent.click(removeListButton);
        expect(screen.getByRole('dialog')).toBeInTheDocument();
      });

      it('should change order when changing the value', async () => {
        renderWithWrapper(<TestEntries />);
        const dropdown = screen.getByLabelText('Order');

        fireEvent.mouseDown(dropdown);
        const options = await screen.findAllByRole('option');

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
        renderWithWrapper(<TestEntries />);
        const dropdown = screen.getByLabelText('Sort By');

        fireEvent.mouseDown(dropdown);
        const options = await screen.findAllByRole('option');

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
