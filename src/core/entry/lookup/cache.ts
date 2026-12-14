import { useState, useEffect, useLayoutEffect, useMemo } from 'react';
import { stringify } from 'qs';
import { uriParser } from 'utils';
import { Method, StatusError, request, snakeCase } from 'utils/fetch';

export interface LookupResult<T> {
  entry?: T;
  error?: StatusError;
}

interface CacheSlot<T> {
  result?: LookupResult<T>;
  promise?: Promise<LookupResult<T>>;
}

const stores = new Map<string, Map<string, CacheSlot<unknown>>>();

const getStore = (namespace: string) => {
  let store = stores.get(namespace);
  if (!store) {
    store = new Map();
    stores.set(namespace, store);
  }
  return store;
};

export const lookupCacheKey = (params: Record<string, unknown>): string =>
  Object.entries(params)
    .filter(([, value]) => value !== undefined && value !== null && value !== '')
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, value]) => `${key}=${value}`)
    .join('&');

export const cachedLookup = async <T>(
  namespace: string,
  key: string,
  fetcher: () => Promise<LookupResult<T>>,
): Promise<LookupResult<T>> => {
  const store = getStore(namespace);
  const existing = store.get(key) as CacheSlot<T> | undefined;

  if (existing?.result) {
    return existing.result;
  }

  if (existing?.promise) {
    return existing.promise;
  }

  const promise = fetcher().then(result => {
    store.set(key, { result });
    return result;
  });

  store.set(key, { promise });
  return promise;
};

export const peekLookup = <T>(namespace: string, key: string): LookupResult<T> | undefined =>
  getStore(namespace).get(key)?.result as LookupResult<T> | undefined;

export const clearLookupCache = (namespace?: string) => {
  if (namespace) {
    stores.delete(namespace);
    return;
  }
  stores.clear();
};

export const apiUrl = (path: string) => `${uriParser(document.baseURI).pathname}api${path}`;

export const useCachedLookup = <T, R>(
  namespace: string,
  path: string,
  options: Record<string, unknown>,
  toEntry: (data: T) => R,
  enabled = true,
) => {
  const cacheKey = useMemo(() => `${path}?${lookupCacheKey(options)}`, [path, options]);
  const cached = enabled ? peekLookup<R>(namespace, cacheKey) : undefined;
  const [entry, setEntry] = useState(cached?.entry);
  const [loading, setLoading] = useState(enabled && !cached);
  const [settled, setSettled] = useState(!enabled || !!cached);
  const [error, setError] = useState(cached?.error);

  useLayoutEffect(() => {
    if (!enabled) {
      setLoading(false);
      setSettled(true);
      return;
    }

    const hit = peekLookup<R>(namespace, cacheKey);
    if (hit) {
      setEntry(hit.entry);
      setError(hit.error);
      setLoading(false);
      setSettled(true);
      return;
    }

    setLoading(true);
    setSettled(false);
  }, [enabled, namespace, cacheKey]);

  useEffect(() => {
    if (!enabled) {
      return undefined;
    }

    const hit = peekLookup<R>(namespace, cacheKey);
    if (hit) {
      return undefined;
    }

    let cancelled = false;
    const query = stringify(snakeCase(options));

    cachedLookup<R>(namespace, cacheKey, async () => {
      const resp = await request<T>(`${path}?${query}`, Method.Get, undefined);
      if (resp.ok) {
        return { entry: toEntry(resp.data) };
      }
      return { error: resp.error };
    })
      .then(result => {
        if (cancelled) {
          return;
        }
        setEntry(result.entry);
        setError(result.error);
        setLoading(false);
        setSettled(true);
      })
      .catch(() => {
        if (cancelled) {
          return;
        }
        setLoading(false);
        setSettled(true);
      });

    return () => {
      cancelled = true;
    };
  }, [namespace, path, cacheKey, enabled, toEntry, options]);

  return { loading, settled, error, entry };
};
