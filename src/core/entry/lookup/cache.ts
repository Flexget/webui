import { StatusError } from 'utils/fetch';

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
