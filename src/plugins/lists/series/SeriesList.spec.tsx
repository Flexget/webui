import { FC } from 'react';
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import fetchMock from 'fetch-mock';
import { renderWithWrapper } from 'utils/tests';
import AppBar from 'core/layout/AppBar';
import { clearLookupCache } from 'core/entry/lookup/cache';
import { TaskContainer } from 'plugins/tasks/hooks';
import SeriesList from './SeriesList';

const TestSeriesList: FC = () => {
  return (
    <TaskContainer.Provider>
      <AppBar toggleSidebar={jest.fn()} />
      <SeriesList />
    </TaskContainer.Provider>
  );
};

const makeList = (id: number) => ({ id, name: `List ${id}`, added_on: '' });

const makeSeries = (id: number, title: string, year: number | null, ids = {}) => ({
  id,
  list_id: 1,
  title,
  year,
  series_identifiers: ids,
  added_on: '',
});

describe('plugins/lists/series', () => {
  beforeEach(() => {
    clearLookupCache();
    fetchMock
      .get('/api/series_list', [makeList(1), makeList(2)])
      .get('glob:/api/series_list/1/series?*', {
        body: [
          makeSeries(1, 'Castle', 2009, { tvdb_id: 83462, tvmaze_id: 68, trakt_show_id: 1410 }),
          makeSeries(2, 'Firefly', null),
          makeSeries(3, 'Lost', null),
        ],
        headers: { 'total-count': '3' },
      })
      .get('glob:/api/series_list/2/series?*', [])
      .get('glob:/api/tvdb/series/*', 404)
      .get('glob:/api/trakt/series/?*', 404)
      .get('glob:/api/tvmaze/series/*', 404)
      .get('/api/tasks', [])
      .catch();
  });

  afterEach(() => {
    cleanup();
    fetchMock.reset();
    clearLookupCache();
  });

  it('should have title Series List', () => {
    renderWithWrapper(<TestSeriesList />);

    expect(screen.queryByText('Series List', { selector: 'h6' })).toBeInTheDocument();
  });

  it('should show series cards looked up by the stored identifiers', async () => {
    renderWithWrapper(<TestSeriesList />);

    expect(await screen.findByText('Castle', { selector: 'h2' })).toBeInTheDocument();
    expect(screen.getByText('Castle (2009)')).toBeInTheDocument();
    expect(fetchMock.called('glob:/api/tvdb/series/83462*')).toBeTrue();
    expect(fetchMock.called('glob:/api/tvmaze/series/68*')).toBeTrue();
    expect(fetchMock.called('glob:/api/trakt/series/?*trakt_id=1410*')).toBeTrue();
  });

  it('should not offer inject', async () => {
    renderWithWrapper(<TestSeriesList />);

    fireEvent.click(await screen.findByText('Castle', { selector: 'h2' }));
    expect(await screen.findByText('1 selected')).toBeInTheDocument();
    expect(screen.getByLabelText('Remove All')).toBeInTheDocument();
    expect(screen.queryByLabelText('Inject All')).not.toBeInTheDocument();
    expect(screen.queryByLabelText('inject')).not.toBeInTheDocument();
  });

  describe('adding', () => {
    const url = '/api/series_list/1/series';

    const add = async (name: string, year?: string) => {
      renderWithWrapper(<TestSeriesList />);
      await screen.findByText('Castle (2009)');
      fireEvent.click(screen.getByLabelText('Add'));
      const dialog = within(await screen.findByRole('dialog'));
      fireEvent.change(dialog.getByLabelText('Series Name'), { target: { value: name } });
      if (year) {
        fireEvent.change(dialog.getByLabelText('Series Year'), { target: { value: year } });
      }
      fireEvent.click(dialog.getByRole('button', { name: 'Add' }));
      await waitFor(() => expect(fetchMock.called(url)).toBeTrue());
      return JSON.parse(fetchMock.lastOptions(url)?.body as unknown as string);
    };

    it('should omit a blank year', async () => {
      fetchMock.post(url, { status: 201, body: makeSeries(4, 'Dark', null) });

      expect(await add('Dark')).toEqual({ series_name: 'Dark' });
      expect(await screen.findByText('Dark', { selector: 'h2' })).toBeInTheDocument();
    });

    it('should send the year as a number', async () => {
      fetchMock.post(url, { status: 201, body: makeSeries(4, 'Dark', 2017) });

      expect(await add('Dark', '2017')).toEqual({ series_name: 'Dark', series_year: 2017 });
      expect(await screen.findByText('Dark (2017)')).toBeInTheDocument();
    });

    it('should show the error for a duplicate', async () => {
      fetchMock.post(url, { status: 409, body: { message: 'series already exists' } });

      await add('Lost');
      expect(await screen.findByText('series already exists')).toBeInTheDocument();
    });
  });

  describe('removing', () => {
    const confirmRemove = async () => {
      const dialog = within(await screen.findByRole('dialog'));
      fireEvent.click(dialog.getByRole('button', { name: 'Remove' }));
    };

    it('should lower the total by the number of removed series', async () => {
      fetchMock.delete('/api/series_list/1/series/batch', 204);
      renderWithWrapper(<TestSeriesList />);

      fireEvent.click(await screen.findByText('Castle', { selector: 'h2' }));
      fireEvent.click(await screen.findByText('Lost', { selector: 'h2' }));
      fireEvent.click(await screen.findByLabelText('Remove All'));
      await confirmRemove();

      expect(await screen.findByText('1–1 of 1')).toBeInTheDocument();
      expect(screen.getByText('Firefly', { selector: 'h2' })).toBeInTheDocument();
    });

    it('should select a remaining list, and clear the series after the last one', async () => {
      fetchMock.delete('glob:/api/series_list/*', {});
      fetchMock.get(
        'glob:/api/series_list/2/series?*',
        { body: [makeSeries(9, 'Fargo', null)], headers: { 'total-count': '1' } },
        { overwriteRoutes: true },
      );
      renderWithWrapper(<TestSeriesList />);
      await screen.findByText('Castle (2009)');

      fireEvent.click(screen.getByLabelText('Remove List'));
      await confirmRemove();
      expect(await screen.findByText('Fargo', { selector: 'h2' })).toBeInTheDocument();
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
      expect(screen.getByRole('tab')).toHaveTextContent('List 2');
      expect(screen.getByRole('tab')).toHaveAttribute('aria-selected', 'true');

      fireEvent.click(screen.getByLabelText('Remove List'));
      await confirmRemove();
      await waitFor(() =>
        expect(screen.queryByText('Fargo', { selector: 'h2' })).not.toBeInTheDocument(),
      );
    });
  });
});
