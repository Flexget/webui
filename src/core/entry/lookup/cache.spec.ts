import { cachedLookup, clearLookupCache, lookupCacheKey } from './cache';

describe('core/entry/lookup/cache', () => {
  afterEach(() => {
    clearLookupCache();
  });

  describe('lookupCacheKey', () => {
    it('builds a stable key from defined params', () => {
      expect(
        lookupCacheKey({ title: 'Inception', tmdbId: 27205, includePosters: true }),
      ).toBe('includePosters=true&title=Inception&tmdbId=27205');
    });

    it('ignores empty values', () => {
      expect(lookupCacheKey({ title: 'Inception', imdbId: undefined, year: '' })).toBe(
        'title=Inception',
      );
    });
  });

  describe('cachedLookup', () => {
    it('deduplicates in-flight requests', async () => {
      const fetcher = jest.fn().mockResolvedValue({ entry: 'result' });

      const [first, second] = await Promise.all([
        cachedLookup('test', 'key', fetcher),
        cachedLookup('test', 'key', fetcher),
      ]);

      expect(fetcher).toHaveBeenCalledTimes(1);
      expect(first).toEqual({ entry: 'result' });
      expect(second).toEqual({ entry: 'result' });
    });

    it('returns cached results without calling fetcher again', async () => {
      const fetcher = jest.fn().mockResolvedValue({ entry: 'result' });

      await cachedLookup('test', 'key', fetcher);
      await cachedLookup('test', 'key', fetcher);

      expect(fetcher).toHaveBeenCalledTimes(1);
    });

    it('isolates namespaces', async () => {
      const tmdbFetcher = jest.fn().mockResolvedValue({ entry: 'tmdb' });
      const traktFetcher = jest.fn().mockResolvedValue({ entry: 'trakt' });

      await cachedLookup('tmdb', 'same-key', tmdbFetcher);
      await cachedLookup('trakt', 'same-key', traktFetcher);

      expect(tmdbFetcher).toHaveBeenCalledTimes(1);
      expect(traktFetcher).toHaveBeenCalledTimes(1);
    });
  });
});
