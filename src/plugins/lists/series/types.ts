import { Entry } from '../base/types';

export enum SortBy {
  Added = 'added',
  Title = 'title',
  Year = 'year',
  ID = 'id',
}

export interface SeriesIdentifiers {
  tvdbId?: string | number;
  tvmazeId?: string | number;
  traktShowId?: string | number;
  embySeriesId?: string | number;
}

export interface SeriesListItem extends Entry {
  year: number | null;
  seriesIdentifiers: SeriesIdentifiers;
  begin?: string | null;
}

export interface SeriesSuggestion {
  provider: string;
  title: string;
  year: number | null;
  seriesIdentifiers: SeriesIdentifiers;
}

export interface AddSeriesValues {
  seriesName: string;
  seriesYear: number | '';
  picked?: SeriesSuggestion;
}
