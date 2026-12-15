import fetchMock from 'fetch-mock';
import { compose } from 'utils';
import { renderWithWrapper } from 'utils/tests';
import { cleanup, waitFor } from '@testing-library/react';
import { RawEpisodeEntry } from 'core/entry/fields/episodes';
import {
  makeRawEntry,
  withEpisodeRawEntry,
  withTraktEpisodeFields,
  withTVMazeEpisodeFields,
  withTraktSeriesFields,
} from '../fixtures';
import { toEpisodeEntry, toSeriesEntry } from '../utils';
import { clearLookupCache } from '../lookup/cache';
import Card from './index';

describe('core/entry/cards/Episode', () => {
  beforeEach(() => {
    clearLookupCache();
    fetchMock
      .get('glob:/api/tvdb/series/*', 404)
      .get('glob:/api/tvdb/episode/*', 404)
      .get('glob:/api/trakt/series/?*', 404)
      .get('glob:/api/tvmaze/series/*', 404)
      .get('glob:/api/tvmaze/episode/*', 404)
      .catch();
  });

  afterEach(() => {
    fetchMock.reset();
    clearLookupCache();
    cleanup();
  });

  const baseRawEntry = withEpisodeRawEntry(makeRawEntry());
  describe('no additional fields', () => {
    const rawEntry = {
      ...baseRawEntry,
      traktEpName: 'some name',
    };
    const entry = toEpisodeEntry(rawEntry);
    it('contains header', async () => {
      const { findByText } = renderWithWrapper(<Card entry={entry} />);

      expect(
        await findByText(`${entry.seriesName} - ${entry.episodeName} - ${entry.seriesId}`, {
          selector: 'h2',
        }),
      ).toBeInTheDocument();
    });

    it('has quality', async () => {
      const { findByText } = renderWithWrapper(<Card entry={entry} />);

      expect(await findByText(entry.quality, { selector: 'span' })).toBeInTheDocument();
    });
  });

  describe('with fields', () => {
    const rawEntry = compose(
      withTraktSeriesFields,
      withTraktEpisodeFields,
      withTVMazeEpisodeFields,
    )(baseRawEntry) as RawEpisodeEntry;
    const entry = toEpisodeEntry(rawEntry);
    const series = toSeriesEntry(rawEntry);
    it('contains header', async () => {
      const { findByText } = renderWithWrapper(<Card entry={entry} />);

      expect(
        await findByText(`${series.seriesName} - ${entry.episodeName} - ${entry.seriesId}`, {
          selector: 'h2',
        }),
      ).toBeInTheDocument();
    });

    it('has quality, contentRating, and genres', async () => {
      const { findByText } = renderWithWrapper(<Card entry={entry} />);

      expect(
        await findByText(
          `${entry.quality}${series.network}${series.contentRating}${series.genres?.join(' ')}`,
          {
            selector: 'span',
          },
        ),
      ).toBeInTheDocument();
    });

    it('has description', async () => {
      const { findByText } = renderWithWrapper(<Card entry={entry} />);

      expect(
        await findByText(`${entry.description}`, {
          selector: 'p',
        }),
      ).toBeInTheDocument();
    });
  });

  it('reuses cached episode lookups across mounts', async () => {
    fetchMock.reset();
    fetchMock
      .get('glob:/api/tvdb/series/*', { tvdb_id: 42, series_name: 'Show' })
      .get('glob:/api/tvdb/episode/*', 404)
      .get('glob:/api/trakt/series/?*', 404)
      .get('glob:/api/tvmaze/series/*', 404)
      .catch();
    const entry = toEpisodeEntry(baseRawEntry);
    const episodeCalls = () =>
      fetchMock.calls().filter(([url]) => String(url).includes('/api/tvdb/episode/42'));

    const { unmount } = renderWithWrapper(<Card entry={entry} />);
    await waitFor(() => expect(episodeCalls()).toHaveLength(1));
    unmount();

    renderWithWrapper(<Card entry={entry} />);
    await waitFor(() => expect(episodeCalls()).toHaveLength(1));
  });
});
