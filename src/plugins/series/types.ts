import { Direction } from 'utils/query';

export interface SeriesIdentifiers {
  tvdbId?: string | number;
  tvmazeId?: string | number;
  traktShowId?: string | number;
  embySeriesId?: string | number;
}

export interface Show {
  name: string;
  alternateNames: string[];
  beginEpisode?: Episode;
  identifiers: SeriesIdentifiers;
  lists: { id: number; name: string }[];
  id: number;
  inTasks: string[];
  latestEntity?: Episode;
}

export interface ShowDialogProps {
  show: Show;
  open: boolean;
  onClose: () => void;
}

export enum SortByShow {
  ShowName = 'show_name',
  LastDownloadDate = 'last_download_date',
  AddedToList = 'added_to_list',
}

export enum ConfigState {
  Active = 'active',
  Configured = 'configured',
  Unconfigured = 'unconfigured',
  All = 'all',
}

export interface GetShowOptions {
  page: number;
  perPage: number;
  order: Direction;
  sortBy: SortByShow;
  inConfig?: ConfigState;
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

/** Either a series that is in the database already by its id, or one by its name */
export type AddShowRequest = { seriesIdentifiers?: SeriesIdentifiers } & (
  { seriesId: number } | { seriesName: string; seriesYear?: number; allowSimilar?: boolean }
);

export interface Release {
  downloaded: boolean;
  episodeId: number;
  firstSeen: string;
  id: number;
  properCount: number;
  quality: string;
  title: string;
}

export enum SortByRelease {
  FirstSeen = 'first_seen',
  Downoaded = 'downloaded',
  ProperCount = 'proper_count',
  Title = 'title',
}

export interface GetReleaseOptions {
  page: number;
  perPage: number;
  order: Direction;
  sortBy: SortByRelease;
}

export enum IdentifiedBy {
  Ep = 'ep',
  Sequence = 'sequence',
  Date = 'date',
}

export interface Episode {
  firstSeen: string;
  id: number;
  identifiedBy: IdentifiedBy;
  identifier: string;
  season: number;
  number: number;
  numberOfReleases: number;
  premier: string | false;
  seriesId: number;
  latestRelease?: Release;
}

export interface GetEpisodeOptions {
  page: number;
  perPage: number;
  order: Direction;
}
