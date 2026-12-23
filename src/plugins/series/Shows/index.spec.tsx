import { FC } from 'react';
import { cleanup, fireEvent, getNodeText, screen, waitFor, within } from '@testing-library/react';
import fetchMock from 'fetch-mock';
import { renderWithWrapper } from 'utils/tests';
import AppBar from 'core/layout/AppBar';
import { clearLookupCache } from 'core/entry/lookup/cache';
import { ALL_LISTS, ListContainer } from 'plugins/lists/base/hooks/list';
import Shows from './index';

const TestShows: FC = () => {
  return (
    <ListContainer.Provider initialState={ALL_LISTS}>
      <AppBar toggleSidebar={jest.fn()} />
      <Shows />
    </ListContainer.Provider>
  );
};

const makeList = (id: number) => ({ id, name: `List ${id}`, added_on: '' });

const makeShow = (id: number, name: string, props = {}) => ({
  id,
  name,
  alternate_names: [],
  in_tasks: [],
  lists: [{ id: 1, name: 'List 1' }],
  identifiers: {},
  begin_episode: null,
  latest_entity: null,
  ...props,
});

const makeResponse = (...body: ReturnType<typeof makeShow>[]) => ({
  body,
  headers: { 'total-count': `${body.length}` },
});

const allUrl = 'glob:/api/series?*in_config=active';
const listUrl = 'glob:/api/series?*list_id=1';

describe('plugins/series/shows', () => {
  beforeEach(() => {
    clearLookupCache();
    fetchMock
      .get('/api/series_list', [makeList(1), makeList(2)])
      .get(listUrl, makeResponse(makeShow(1, 'Castle (2009)')))
      .get('glob:/api/series?*list_id=2', [])
      .get(
        'glob:/api/series?*',
        makeResponse(
          makeShow(1, 'Castle (2009)', {
            identifiers: { tvdb_id: 83462, tvmaze_id: 68, trakt_show_id: 1410 },
            in_tasks: ['tv', 'more tv'],
          }),
          makeShow(2, 'Lost', { lists: [], in_tasks: ['tv'] }),
        ),
      )
      .get('glob:/api/tvdb/series/*', 404)
      .get('glob:/api/trakt/series/?*', 404)
      .get('glob:/api/tvmaze/series/*', 404)
      .get('glob:/api/series_list/lookup/?*', [])
      .catch();
  });

  afterEach(() => {
    cleanup();
    fetchMock.reset();
    clearLookupCache();
  });

  const headings = () => screen.queryAllByRole('heading', { level: 2 }).map(getNodeText);
  const selectTab = async (name: string) =>
    fireEvent.click(await screen.findByRole('tab', { name }));

  const select = async (name: string) => {
    fireEvent.click((await screen.findAllByLabelText('Actions'))[0]);
    fireEvent.click(await screen.findByRole('menuitem', { name }));
  };

  it('should show the state of the series, looked up by the stored identifiers', async () => {
    renderWithWrapper(<TestShows />);

    await waitFor(() => expect(headings()).toEqual(['Castle (2009)', 'Lost']));
    expect(fetchMock.lastUrl(allUrl)).not.toContain('list_id');
    expect(screen.queryByText('Followed by:')).not.toBeInTheDocument();
    expect(screen.queryByText('On lists:')).not.toBeInTheDocument();
    await select('Show details');
    // Of the other series
    expect(screen.getAllByText('Summary')).toHaveLength(1);
    expect(screen.getByText('Series name:')).toBeInTheDocument();
    expect(screen.getByText('tv, more tv')).toBeInTheDocument();
    expect(screen.getByText('On lists:')).toBeInTheDocument();
    await select('Show summary');
    expect(screen.queryByText('On lists:')).not.toBeInTheDocument();
    // Shared by the card and its menu
    expect(fetchMock.calls('glob:/api/tvdb/series/83462*')).toHaveLength(1);
    expect(fetchMock.called('glob:/api/tvmaze/series/68*')).toBeTrue();
    expect(fetchMock.called('glob:/api/trakt/series/?*trakt_id=1410*')).toBeTrue();
  });

  it('should show the series of the selected list', async () => {
    renderWithWrapper(<TestShows />);
    expect(await screen.findByRole('tab', { name: 'All' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(screen.queryByLabelText('Remove List')).not.toBeInTheDocument();

    await selectTab('List 1');
    await waitFor(() => expect(headings()).toEqual(['Castle (2009)']));
    await select('Show details');
    expect(screen.getByText('no task yet')).toBeInTheDocument();
    expect(screen.getByLabelText('Remove List')).toBeInTheDocument();
  });

  it('should ignore the response for a list that is not selected anymore', async () => {
    let respond: (response: {}) => void = () => {};
    fetchMock.get(listUrl, new Promise(resolve => (respond = resolve)), { overwriteRoutes: true });
    renderWithWrapper(<TestShows />);

    await selectTab('List 1');
    await waitFor(() => expect(fetchMock.called(listUrl)).toBeTrue());
    await selectTab('All');
    expect(screen.getByRole('tab', { name: 'All' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByLabelText('Series Name')).toBeEnabled();
    respond(makeResponse(makeShow(9, 'Fargo')));
    await fetchMock.flush(true);
    await waitFor(() => expect(headings()).toEqual(['Castle (2009)', 'Lost']));
  });

  it('should start from the first page when changing the list or what is shown', async () => {
    fetchMock.get(
      'glob:/api/series?*',
      { body: [makeShow(1, 'Castle (2009)')], headers: { 'total-count': '100' } },
      { overwriteRoutes: true },
    );
    renderWithWrapper(<TestShows />);
    const lastQuery = () =>
      new URLSearchParams(fetchMock.lastUrl('glob:/api/series?*')?.split('?')[1]);
    const nextPage = async () => {
      fireEvent.click(await screen.findByLabelText('Go to next page'));
      await waitFor(() => expect(lastQuery().get('page')).toBe('2'));
    };

    await nextPage();
    fireEvent.mouseDown(screen.getByLabelText('Show'));
    fireEvent.click(await screen.findByRole('option', { name: 'Everything' }));
    await waitFor(() => expect(lastQuery().get('in_config')).toBe('all'));
    expect(lastQuery().get('page')).toBe('1');

    await nextPage();
    await selectTab('List 1');
    await waitFor(() => expect(fetchMock.called(listUrl)).toBeTrue());
    // The form must not bring the old page back
    fireEvent.mouseDown(screen.getByLabelText('Order'));
    fireEvent.click(await screen.findByRole('option', { name: 'Desc' }));
    await waitFor(() => expect(fetchMock.called('glob:/api/series?*order=desc*')).toBeTrue());
    expect(fetchMock.lastUrl('glob:/api/series?*order=desc*')).toContain('page=1&');
  });

  describe('Header', () => {
    it('should change order when changing the value', async () => {
      const { findAllByRole, getByLabelText } = renderWithWrapper(<TestShows />);
      const dropdown = getByLabelText('Order');

      fireEvent.mouseDown(dropdown);
      const options = await findAllByRole('option');

      expect(options).toHaveLength(2);
      expect(dropdown).toHaveTextContent(getNodeText(options[1]));
      fireEvent.click(options[0]);
      expect(dropdown).toHaveTextContent(getNodeText(options[0]));
      await waitFor(() =>
        expect(
          fetchMock.called(`glob:/api/series?*order=${options[0].getAttribute('data-value')}*`),
        ).toBeTrue(),
      );
    });

    it('should change config when changing the value', async () => {
      const { findAllByRole, getByLabelText } = renderWithWrapper(<TestShows />);
      const dropdown = getByLabelText('Show');

      fireEvent.mouseDown(dropdown);
      const options = await findAllByRole('option');

      expect(options).toHaveLength(4);
      expect(dropdown).toHaveTextContent(getNodeText(options[0]));
      fireEvent.click(options[1]);
      expect(dropdown).toHaveTextContent(getNodeText(options[1]));
      await waitFor(() =>
        expect(
          fetchMock.called(`glob:/api/series?*in_config=${options[1].getAttribute('data-value')}*`),
        ).toBeTrue(),
      );
    });

    it('should change sortBy when changing the value', async () => {
      const { findAllByRole, getByLabelText } = renderWithWrapper(<TestShows />);
      const dropdown = getByLabelText('Sort By');

      fireEvent.mouseDown(dropdown);
      const options = await findAllByRole('option');

      expect(options).toHaveLength(3);
      expect(dropdown).toHaveTextContent(getNodeText(options[0]));
      fireEvent.click(options[1]);
      expect(dropdown).toHaveTextContent(getNodeText(options[1]));
      await waitFor(() =>
        expect(
          fetchMock.called(`glob:/api/series?*sort_by=${options[1].getAttribute('data-value')}*`),
        ).toBeTrue(),
      );
    });
  });

  describe('adding', () => {
    const url = '/api/series_list/1/series';
    const lastBody = (to = url) => JSON.parse(fetchMock.lastOptions(to)?.body as unknown as string);

    const add = async (name: string, year?: string, to = url) => {
      await screen.findByRole('heading', { name: 'Castle (2009)' });
      fireEvent.change(screen.getByLabelText('Series Name'), { target: { value: name } });
      if (year) {
        fireEvent.change(screen.getByLabelText('Year'), { target: { value: year } });
      }
      fireEvent.click(screen.getByRole('button', { name: 'Add' }));
      await waitFor(() => expect(fetchMock.called(to)).toBeTrue());
      return lastBody(to);
    };

    it('should omit a blank year, and send it as a number', async () => {
      fetchMock.post(url, { status: 201, body: makeShow(4, 'Dark') });
      renderWithWrapper(<TestShows />);

      expect(await add('Dark')).toEqual({ series_name: 'Dark' });
      await waitFor(() => expect(headings()).toEqual(['Dark', 'Castle (2009)', 'Lost']));
      expect(screen.getByText('1–3 of 3')).toBeInTheDocument();
      expect(await add('Dark', '2017')).toEqual({ series_name: 'Dark', series_year: 2017 });
    });

    it('should not have a series twice when it is added to a list', async () => {
      fetchMock.post(url, { status: 201, body: makeShow(2, 'Lost') });
      renderWithWrapper(<TestShows />);

      await add('Lost');
      await waitFor(() => expect(headings()).toEqual(['Lost', 'Castle (2009)']));
      expect(screen.getByText('1–2 of 2')).toBeInTheDocument();
    });

    it('should add to the chosen list', async () => {
      const otherUrl = '/api/series_list/2/series';
      fetchMock.post(otherUrl, { status: 201, body: makeShow(4, 'Dark') });
      renderWithWrapper(<TestShows />);

      await screen.findByRole('tab', { name: 'List 2' });
      fireEvent.mouseDown(screen.getByLabelText('Add to List'));
      fireEvent.click(await screen.findByRole('option', { name: 'List 2' }));
      expect(await add('Dark', undefined, otherUrl)).toEqual({ series_name: 'Dark' });

      // There is nothing to choose when showing a list
      await selectTab('List 1');
      expect(screen.queryByLabelText('Add to List')).not.toBeInTheDocument();
    });

    it('should show an error only for the list it is about', async () => {
      fetchMock.post(url, { status: 409, body: { message: 'already exists' } });
      renderWithWrapper(<TestShows />);

      await add('Lost');
      expect(await screen.findByText('already exists')).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /^Use/ })).not.toBeInTheDocument();
      expect(screen.getByLabelText('Series Name')).toHaveValue('Lost');

      await selectTab('List 2');
      await waitFor(() => expect(screen.queryByText('already exists')).not.toBeInTheDocument());
    });

    it.each([
      ['Use Lost (2004)', { series_id: 7 }],
      ['Add as a different series', { series_name: 'Lost', allow_similar: true }],
    ])('should offer "%s" when there is a similar series', async (name, expected) => {
      fetchMock.post(url, {
        status: 409,
        body: { message: 'may be the same', similar: [{ id: 7, name: 'Lost (2004)' }] },
      });
      renderWithWrapper(<TestShows />);
      await add('Lost');
      const button = await screen.findByRole('button', { name });

      fetchMock.post(url, { status: 201, body: makeShow(7, 'Added') }, { overwriteRoutes: true });
      fireEvent.click(button);
      await waitFor(() => expect(headings()).toContain('Added'));
      expect(lastBody()).toEqual(expected);
      expect(screen.queryByText('may be the same')).not.toBeInTheDocument();
      expect(screen.getByLabelText('Series Name')).toHaveValue('');
    });

    it('should not be possible without a list', async () => {
      fetchMock.get('/api/series_list', [], { overwriteRoutes: true });
      renderWithWrapper(<TestShows />);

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
      renderWithWrapper(<TestShows />);
      await screen.findByRole('heading', { name: 'Castle (2009)' });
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
      fetchMock.post(url, { status: 201, body: makeShow(4, 'Castle (2003)') });
      const name = await pick();

      expect(lastBody()).toEqual({
        series_name: 'Castle',
        series_year: 2003,
        series_identifiers: { trakt_show_id: 2, tvdb_id: 82607 },
      });
      await waitFor(() => expect(headings()).toContain('Castle (2003)'));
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
      fetchMock.post(url, { status: 201, body: makeShow(4, 'castl') });
      await typeName();
      await waitFor(() => expect(fetchMock.called(lookup)).toBeTrue());
      fireEvent.click(screen.getByRole('button', { name: 'Add' }));

      await waitFor(() => expect(fetchMock.called(url)).toBeTrue());
      expect(lastBody()).toEqual({ series_name: 'castl' });
    });
  });

  describe('begin', () => {
    const url = '/api/series/1';

    const edit = async (begin: string | null, value: string) => {
      fetchMock.get(
        'glob:/api/series?*',
        makeResponse(
          makeShow(1, 'Castle (2009)', { begin_episode: begin && { identifier: begin } }),
        ),
        { overwriteRoutes: true },
      );
      renderWithWrapper(<TestShows />);
      await select('Set begin…');
      const field = await screen.findByLabelText('Begin');
      expect(field).toHaveValue(begin ?? '');
      fireEvent.change(field, { target: { value } });
      fireEvent.click(screen.getByRole('button', { name: 'Save' }));
      await waitFor(() => expect(fetchMock.called(url, { method: 'PUT' })).toBeTrue());
      return JSON.parse(fetchMock.lastOptions(url)?.body as unknown as string);
    };

    it.each([
      [null, ' s04e01 ', 's04e01', { begin_episode: { identifier: 'S04E01' } }],
      ['S04E01', '', null, {}],
    ])('should change %s to "%s"', async (begin, value, sent, response) => {
      // The response does not have the latest release, nor a cleared begin
      fetchMock.put(url, { id: 1, name: 'Castle (2009)', ...response });

      expect(await edit(begin, value)).toEqual({ begin_episode: sent });
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
      expect(screen.queryAllByText('S04E01')).toHaveLength(sent ? 1 : 0);
      await select('Show details');
      expect(screen.getByText('On lists:')).toBeInTheDocument();
    });

    it('should stay open and explain an invalid value', async () => {
      fetchMock.put(url, { status: 422, body: { message: 'validation error' } });

      await edit(null, 'bla');
      expect(await screen.findByText(/^Not valid. Use S04E01/)).toBeInTheDocument();
      expect(screen.getByLabelText('Begin')).toHaveValue('bla');
    });
  });

  describe('lists', () => {
    const openLists = async () => {
      await select('Lists…');
      return screen.findByRole('checkbox', { name: 'List 1' });
    };
    const close = () => fireEvent.click(screen.getByRole('button', { name: 'Close' }));

    it('should add to a list', async () => {
      const url = '/api/series_list/2/series';
      fetchMock.post(url, { status: 201, body: makeShow(1, 'Castle (2009)') });
      renderWithWrapper(<TestShows />);

      expect(await openLists()).toBeChecked();
      const other = screen.getByRole('checkbox', { name: 'List 2' });
      expect(other).not.toBeChecked();
      fireEvent.click(other);
      await waitFor(() => expect(other).toBeChecked());
      expect(JSON.parse(fetchMock.lastOptions(url)?.body as unknown as string)).toEqual({
        series_id: 1,
      });
    });

    it('should keep the series on the page of the list until closing', async () => {
      fetchMock.delete('/api/series_list/1/series/1', {});
      renderWithWrapper(<TestShows />);
      await selectTab('List 1');
      await waitFor(() => expect(headings()).toEqual(['Castle (2009)']));

      const checkbox = await openLists();
      fireEvent.click(checkbox);
      await waitFor(() => expect(checkbox).not.toBeChecked());
      expect(
        screen.getByRole('heading', { name: 'Castle (2009)', hidden: true }),
      ).toBeInTheDocument();
      close();
      await waitFor(() => expect(headings()).toEqual([]));
    });

    it('should show why the list could not be changed', async () => {
      fetchMock.delete('/api/series_list/1/series/1', { status: 404, body: { message: 'gone' } });
      renderWithWrapper(<TestShows />);

      const checkbox = await openLists();
      fireEvent.click(checkbox);
      expect(await screen.findByText('gone')).toBeInTheDocument();
      expect(checkbox).toBeChecked();
      close();
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
      expect(headings()).toEqual(['Castle (2009)', 'Lost']);
    });
  });

  describe('removing', () => {
    const confirmRemove = async () => {
      const dialog = within(await screen.findByRole('dialog'));
      fireEvent.click(dialog.getByRole('button', { name: 'Remove' }));
    };

    it.each([
      ['/api/series/1', false],
      ['/api/series/1?forget=true', true],
    ])('should delete the series with %s', async (url, forget) => {
      fetchMock.delete(url, {});
      renderWithWrapper(<TestShows />);
      // It means the same when showing a list
      await selectTab('List 1');
      await waitFor(() => expect(headings()).toEqual(['Castle (2009)']));

      await select('Delete with history…');
      expect(await screen.findByText(/removes it from list\(s\): List 1\./)).toBeInTheDocument();
      if (forget) {
        fireEvent.click(screen.getByRole('checkbox', { name: /^Also forget/ }));
      }
      await confirmRemove();
      await waitFor(() => expect(headings()).toEqual([]));
      expect(fetchMock.calls(url, { method: 'DELETE' })).toHaveLength(1);
    });

    it('should show all of the series after removing the last list', async () => {
      fetchMock.get('/api/series_list', [makeList(1)], { overwriteRoutes: true });
      fetchMock.delete('/api/series_list/1', {});
      renderWithWrapper(<TestShows />);
      await selectTab('List 1');

      fireEvent.click(await screen.findByLabelText('Remove List'));
      await confirmRemove();
      await waitFor(() => expect(headings()).toEqual(['Castle (2009)', 'Lost']));
      expect(screen.getByRole('tab', { name: 'All' })).toHaveAttribute('aria-selected', 'true');
    });
  });
});
