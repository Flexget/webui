import { cleanup, waitFor } from '@testing-library/react';
import fetchMock from 'fetch-mock';
import { compose } from 'utils';
import { normalizeMinutes } from 'utils/time';
import { renderWithWrapper } from 'utils/tests';
import { clearLookupCache } from '../lookup/cache';
import { makeRawEntry, withMovieRawEntry, withTMDBFields, withTraktFields } from '../fixtures';
import { toMovieEntry } from '../utils';
import Card from './index';

describe('core/entry/cards/Movie', () => {
  beforeEach(() => {
    clearLookupCache();
    fetchMock.get('glob:/api/tmdb/movies?*', 404).get('glob:/api/trakt/movies?*', 404).catch();
  });

  afterEach(() => {
    fetchMock.reset();
    clearLookupCache();
    cleanup();
  });

  const baseRawEntry = withMovieRawEntry(makeRawEntry());
  describe('no additional fields', () => {
    const rawEntry = baseRawEntry;
    const entry = toMovieEntry(rawEntry);
    it('contains header', async () => {
      const { findByText } = renderWithWrapper(<Card entry={entry} />);

      expect(await findByText(`${entry.movieName} (${entry.movieYear})`)).toBeInTheDocument();
    });

    it('contains quality', async () => {
      const { findByText } = renderWithWrapper(<Card entry={entry} />);

      expect(await findByText(entry.quality)).toBeInTheDocument();
    });
  });

  describe('with fields', () => {
    const rawEntry = compose(withTraktFields, withTMDBFields)(baseRawEntry);
    const entry = toMovieEntry(rawEntry);
    it('contains header', async () => {
      const { findByText } = renderWithWrapper(<Card entry={entry} />);

      expect(await findByText(`${entry.movieName} (${entry.movieYear})`)).toBeInTheDocument();
    });

    it('contains quality, runtime, and genres', async () => {
      const { findByText } = renderWithWrapper(<Card entry={entry} />);

      expect(
        await findByText(
          `${entry.quality}${normalizeMinutes(entry.runtime ?? 0)}${entry.genres?.join(' ')}`,
        ),
      ).toBeInTheDocument();
    });

    it('contains description', async () => {
      const { findByText } = renderWithWrapper(<Card entry={entry} />);

      expect(await findByText(`${entry.description}`)).toBeInTheDocument();
    });
  });

  it('skips trakt lookup when tmdb succeeds', async () => {
    fetchMock.reset();
    clearLookupCache();
    fetchMock
      .get('glob:/api/tmdb/movies?*', {
        id: 1,
        name: 'Test Movie',
        year: 2020,
        original_name: 'Test Movie',
        runtime: 120,
        overview: 'A test.',
        genres: ['Action'],
        rating: 8,
        votes: 100,
        imdb_id: 'tt123',
        homepage: '',
        posters: [{ urls: { original: 'http://example.com/poster.jpg' }, height: 1, width: 1 }],
      })
      .get('glob:/api/trakt/movies?*', 404)
      .catch();

    const entry = toMovieEntry(withMovieRawEntry(makeRawEntry()));
    renderWithWrapper(<Card entry={entry} />);

    await waitFor(() => {
      expect(fetchMock.calls().filter(([url]) => String(url).includes('/api/tmdb/movies'))).toHaveLength(1);
      expect(fetchMock.calls().filter(([url]) => String(url).includes('/api/trakt/movies'))).toHaveLength(0);
    });
  });
});
