import { useMemo, useCallback, FC } from 'react';
import { Typography } from '@mui/material';
import { useContainer } from 'unstated-next';
import { useFlexgetAPI, APIRequest, RequestState } from 'core/api';
import { TVDBFields, TVMazeFields, TraktFields } from 'core/entry/fields/series';
import { Method } from 'utils/fetch';
import { AddSeriesValues, SortBy, SeriesListItem } from './types';
import SeriesNameField from './SeriesNameField';
import Begin from './Begin';
import { createPluginContainer } from '../base/hooks/api';
import { EntryContainer, actions } from '../base/hooks/entry';
import { ListContainer } from '../base/hooks/list';

const seriesToEntry = (series: SeriesListItem): SeriesListItem => {
  const { tvdbId, tvmazeId, traktShowId } = series.seriesIdentifiers ?? {};

  return {
    ...series,
    entry: {
      title: series.year ? `${series.title} (${series.year})` : series.title,
      originalUrl: '',
      quality: '',
      seriesName: series.title,
      seriesYear: series.year ?? undefined,
      // The card's lookups know these identifiers by different names than the API
      [TVDBFields.ID]: tvdbId,
      [TVMazeFields.ID]: tvmazeId,
      [TraktFields.ID]: traktShowId,
    },
  };
};

function useSeriesAPI<T extends SeriesListItem>(
  url: string,
  method?: Method,
): [RequestState, APIRequest<T>];
function useSeriesAPI<T extends SeriesListItem[]>(
  url: string,
  method?: Method,
): [RequestState, APIRequest<T>];
function useSeriesAPI(url: string, method?: Method) {
  const [state, makeRequest] = useFlexgetAPI<SeriesListItem | SeriesListItem[]>(url, method);

  const request = useCallback(
    async (...args: Parameters<typeof makeRequest>) => {
      const resp = await makeRequest(...args);

      if (resp.ok) {
        resp.data = Array.isArray(resp.data)
          ? resp.data.map(seriesToEntry)
          : seriesToEntry(resp.data);
      }
      return resp;
    },
    [makeRequest],
  );

  return [state, request];
}

const useAddSeries = (listId?: number): [RequestState, APIRequest<SeriesListItem>] => {
  const [state, request] = useSeriesAPI<SeriesListItem>(
    `/series_list/${listId}/series`,
    Method.Post,
  );

  const addSeries = useCallback(
    (body: unknown) => {
      const { seriesName, seriesYear, picked } = body as AddSeriesValues;
      // The picked series is not what is being added, if its name or year was edited afterwards
      const isPicked = picked?.title === seriesName && (!picked.year || picked.year === seriesYear);

      return request({
        seriesName,
        // The API rejects empty values, so fields left blank have to be omitted
        ...(seriesYear !== '' && { seriesYear }),
        ...(isPicked && { seriesIdentifiers: picked.seriesIdentifiers }),
      });
    },
    [request],
  );

  return [state, addSeries];
};

export const useSetBegin = (seriesId: number) => {
  const [{ listId }] = useContainer(ListContainer);
  const [, dispatch] = useContainer(EntryContainer);
  const [state, request] = useSeriesAPI<SeriesListItem>(
    `/series_list/${listId}/series/${seriesId}`,
    Method.Patch,
  );

  const setBegin = useCallback(
    async (begin: string | null) => {
      const resp = await request({ begin });
      if (resp.ok) {
        dispatch(actions.updateEntry(resp.data));
      }
      return resp;
    },
    [dispatch, request],
  );

  return [state, setBegin] as const;
};

const ActionsLeft: FC<{ entry: SeriesListItem }> = ({ entry }) => (
  <>
    {/* The card heading comes from the online lookup, this is what the list actually holds */}
    <Typography variant="body2" color="textSecondary" component="span" sx={{ mr: 1 }}>
      {entry.entry.title}
    </Typography>
    <Begin entry={entry} />
  </>
);

export const SeriesListContainer = createPluginContainer<SeriesListItem>(() => {
  return {
    hideInject: true,
    inlineAdd: true,
    card: { ActionsLeft },
    sortByOptions: useMemo(
      () => [
        {
          value: SortBy.Added,
          label: 'Date Added',
        },
        {
          value: SortBy.Title,
          label: 'Title',
        },
        {
          value: SortBy.Year,
          label: 'Year',
        },
        {
          value: SortBy.ID,
          label: 'ID',
        },
      ],
      [],
    ),
    addEntryProps: useMemo(
      () => [
        {
          label: 'Series Name',
          name: 'seriesName',
          Field: SeriesNameField,
        },
        {
          label: 'Year',
          name: 'seriesYear',
          type: 'number',
        },
      ],
      [],
    ),
    api: {
      list: {
        useGet: () => useFlexgetAPI('/series_list'),
        useAdd: () => useFlexgetAPI('/series_list', Method.Post),
        useRemove: (listId?: number) => useFlexgetAPI(`/series_list/${listId}`, Method.Delete),
      },
      entry: {
        useGet: (listId: number | undefined, query: string) =>
          useSeriesAPI<SeriesListItem[]>(`/series_list/${listId}/series?${query}`),
        useAdd: useAddSeries,
        useRemove: (listId: number | undefined, entryId: number | undefined) =>
          useFlexgetAPI(`/series_list/${listId}/series/${entryId}`, Method.Delete),
        useRemoveBulk: (listId: number | undefined) =>
          useFlexgetAPI(`/series_list/${listId}/series/batch`, Method.Delete),
      },
    },
  };
});
