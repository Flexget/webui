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
      .get('glob:/api/series_list/lookup/?*', [])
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
      fireEvent.change(screen.getByLabelText('Series Name'), { target: { value: name } });
      if (year) {
        fireEvent.change(screen.getByLabelText('Year'), { target: { value: year } });
      }
      fireEvent.click(screen.getByRole('button', { name: 'Add' }));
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
      expect(screen.getByLabelText('Series Name')).toHaveValue('Lost');

      // It is not about the other list
      fireEvent.click(screen.getByRole('tab', { name: 'List 2' }));
      await waitFor(() =>
        expect(screen.queryByText('series already exists')).not.toBeInTheDocument(),
      );
    });

    it('should not allow adding without a name or a list', async () => {
      fetchMock.get('/api/series_list', [], { overwriteRoutes: true });
      renderWithWrapper(<TestSeriesList />);

      expect(await screen.findByText(/There are no lists yet/)).toBeInTheDocument();
      expect(screen.getByLabelText('Series Name')).toBeDisabled();
      expect(screen.getByRole('button', { name: 'Add' })).toBeDisabled();
    });
  });

  describe('suggestions', () => {
    const url = '/api/series_list/1/series';
    const lookup = 'glob:/api/series_list/lookup/?*';
    const suggestions = [
      ['Castle', 2009, { trakt_show_id: 1410, tvdb_id: 83462 }],
      ['Castle', 2003, { trakt_show_id: 2, tvdb_id: 82607 }],
    ].map(([title, year, ids]) => ({
      provider: 'trakt',
      title,
      year,
      series_identifiers: ids,
    }));

    const typeName = async () => {
      renderWithWrapper(<TestSeriesList />);
      await screen.findByText('Castle (2009)');
      const name = screen.getByRole('combobox', { name: 'Series Name' });
      fireEvent.change(name, { target: { value: 'castl' } });
      return name;
    };

    const pick = async () => {
      fetchMock.get(lookup, suggestions, { overwriteRoutes: true });
      const name = await typeName();
      fireEvent.click(await screen.findByRole('option', { name: /Castle \(2003\)/ }));
      await waitFor(() => expect(fetchMock.called(url)).toBeTrue());
      return name;
    };

    const lastBody = () => JSON.parse(fetchMock.lastOptions(url)?.body as unknown as string);

    it('should add the picked series with its identifiers right away', async () => {
      fetchMock.post(url, { status: 201, body: makeSeries(4, 'Castle', 2003) });
      const name = await pick();

      expect(lastBody()).toEqual({
        series_name: 'Castle',
        series_year: 2003,
        series_identifiers: { trakt_show_id: 2, tvdb_id: 82607 },
      });
      expect(await screen.findByText('Castle (2003)')).toBeInTheDocument();
      await waitFor(() => expect(name).toHaveValue(''));
      expect(name).toHaveFocus();
      expect(fetchMock.calls(url)).toHaveLength(1);
      // The picked name itself is not looked up
      expect(fetchMock.calls(lookup)).toHaveLength(1);
      expect(fetchMock.lastUrl(lookup)).toEndWith('?query=castl');
    });

    it.each([
      ['Series Name', 'Castles', { series_name: 'Castles', series_year: 2003 }],
      ['Year', '2009', { series_name: 'Castle', series_year: 2009 }],
    ])(
      'should not send the identifiers after a failure and editing %s',
      async (label, value, expected) => {
        fetchMock.post(url, { status: 409, body: { message: 'series already exists' } });
        const name = await pick();
        expect(await screen.findByText('series already exists')).toBeInTheDocument();
        expect(name).toHaveValue('Castle');
        expect(screen.getByRole('spinbutton', { name: 'Year' })).toHaveValue(2003);

        const role = label === 'Year' ? 'spinbutton' : 'combobox';
        fireEvent.change(screen.getByRole(role, { name: label }), { target: { value } });
        fireEvent.click(screen.getByRole('button', { name: 'Add' }));

        await waitFor(() => expect(fetchMock.calls(url)).toHaveLength(2));
        expect(lastBody()).toEqual(expected);
      },
    );

    it('should not show the previous suggestions while loading new ones', async () => {
      fetchMock.get(lookup, suggestions, { overwriteRoutes: true });
      const name = await typeName();
      await screen.findByRole('option', { name: /Castle \(2003\)/ });

      fetchMock.get(lookup, new Promise(() => {}), { overwriteRoutes: true });
      fireEvent.change(name, { target: { value: 'severance' } });

      // Right after typing, and when the lookup has started
      expect(screen.queryByRole('option')).not.toBeInTheDocument();
      await waitFor(() => expect(fetchMock.lastUrl(lookup)).toEndWith('?query=severance'));
      expect(screen.getByText('Loading…')).toBeInTheDocument();
      expect(screen.queryByRole('option')).not.toBeInTheDocument();
    });

    it('should allow adding by name when the lookup fails', async () => {
      fetchMock.get(lookup, 404, { overwriteRoutes: true });
      fetchMock.post(url, { status: 201, body: makeSeries(4, 'castl', null) });
      await typeName();
      await waitFor(() => expect(fetchMock.called(lookup)).toBeTrue());
      fireEvent.click(screen.getByRole('button', { name: 'Add' }));

      await waitFor(() => expect(fetchMock.called(url)).toBeTrue());
      expect(lastBody()).toEqual({ series_name: 'castl' });
    });
  });

  describe('begin', () => {
    const url = '/api/series_list/1/series/1';

    const edit = async (begin: string | null, value: string) => {
      fetchMock.get(
        'glob:/api/series_list/1/series?*',
        { body: [{ ...makeSeries(1, 'Castle', 2009), begin }], headers: { 'total-count': '1' } },
        { overwriteRoutes: true },
      );
      renderWithWrapper(<TestSeriesList />);
      const name = begin ? `Begin: ${begin}` : 'Set begin';
      fireEvent.click(await screen.findByRole('button', { name }));
      const field = await screen.findByLabelText('Begin');
      expect(field).toHaveValue(begin ?? '');
      fireEvent.change(field, { target: { value } });
      fireEvent.click(screen.getByRole('button', { name: 'Save' }));
      await waitFor(() => expect(fetchMock.called(url, { method: 'PATCH' })).toBeTrue());
      return JSON.parse(fetchMock.lastOptions(url)?.body as unknown as string);
    };

    it.each([
      [null, ' s04e01 ', 's04e01', 'S04E01', 'Begin: S04E01'],
      ['S04E01', '', null, null, 'Set begin'],
    ])('should change %s to "%s"', async (begin, value, sent, stored, label) => {
      fetchMock.patch(url, { ...makeSeries(1, 'Castle', 2009), begin: stored });

      expect(await edit(begin, value)).toEqual({ begin: sent });
      expect(await screen.findByRole('button', { name: label })).toBeInTheDocument();
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
      expect(screen.getByText('Castle (2009)')).toBeInTheDocument();
    });

    it('should stay open and explain an invalid value', async () => {
      fetchMock.patch(url, { status: 422, body: { message: 'validation error' } });

      await edit(null, 'bla');
      expect(await screen.findByText(/^Not valid. Use S04E01/)).toBeInTheDocument();
      expect(screen.getByLabelText('Begin')).toHaveValue('bla');
    });

    it('should not be offered when the daemon does not support it', async () => {
      renderWithWrapper(<TestSeriesList />);

      expect(await screen.findByText('Castle (2009)')).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Set begin' })).not.toBeInTheDocument();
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
