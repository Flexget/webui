import { useMemo } from 'react';
import { toEpisodeEntry } from 'core/entry/utils';
import { useSeriesLookup } from 'core/entry/lookup/series';
import { EpisodeFields, TVDBFields, TVMazeFields, EpisodeEntry } from '../fields/episodes';
import {
  SeriesEntry,
  TVDBFields as SeriesTVDBFields,
  TVMazeFields as SeriesTVMazeFields,
} from '../fields/series';
import { apiUrl, useCachedLookup } from './cache';

export interface TVDBOptions {
  airDate?: number;
  absoluteNumber?: number;
  language?: string;
  epNumber?: number;
  seasonNumber?: number;
}

interface TVDBEpisode {
  absoluteNumber: number;
  director: string;
  episodeName: string;
  episodeNumber: number;
  expired: boolean;
  firstAired: string;
  id: number;
  image: string;
  last_update: number;
  overview: string;
  rating: 7.1;
  seasonNumber: number;
  seriesId: number;
}

const pad = (num: number) => `${num}`.padStart(2, '0');

const tvdbToFields = (episode: TVDBEpisode): EpisodeFields => ({
  seriesEpisode: episode.episodeNumber,
  seriesSeason: episode.seasonNumber,
  seriesId: `S${pad(episode.seasonNumber)}E${pad(episode.episodeNumber)}`,
  [TVDBFields.Name]: episode.episodeName,
  [TVDBFields.Image]: episode.image,
  [TVDBFields.Description]: episode.overview,
  [TVDBFields.Url]: `http://thetvdb.com/index.php?tab=episode&id=${episode.id}`,
  [TVDBFields.ID]: episode.id,
});

export const useTVDBLookup = (tvdbId: string | number | undefined, options: TVDBOptions) =>
  useCachedLookup<TVDBEpisode, EpisodeFields>(
    'tvdb-episode',
    apiUrl(`/tvdb/episode/${tvdbId}`),
    options as Record<string, unknown>,
    tvdbToFields,
    !!tvdbId,
  );

interface TVMazeEpisode {
  airdate: string;
  airstamp: string;
  lastUpdate: string;
  mediumImage: 'string';
  number: number;
  originalImage: string;
  runtime: number;
  seasonNumber: number;
  seriesId: number;
  summary: string;
  title: string;
  tvmazeId: number;
  url: string;
}

export interface TVMazeOptions {
  airDate?: number;
  absoluteNumber?: number;
  language?: string;
  epNum?: number;
  seasonNum?: number;
}

const tvMazeToFields = (episode: TVMazeEpisode): EpisodeFields => ({
  seriesEpisode: episode.number,
  seriesSeason: episode.seasonNumber,
  seriesId: `S${pad(episode.seasonNumber)}E${pad(episode.number)}`,
  [TVMazeFields.Image]: episode.originalImage,
  [TVMazeFields.Description]: episode.summary,
  [TVMazeFields.Url]: episode.url,
  [TVMazeFields.ID]: episode.tvmazeId,
});

export const useTVMazeLookup = (seriesId: string | number | undefined, options: TVMazeOptions) =>
  useCachedLookup<TVMazeEpisode, EpisodeFields>(
    'tvmaze-episode',
    apiUrl(`/tvmaze/episode/${seriesId}`),
    options as Record<string, unknown>,
    tvMazeToFields,
    !!seriesId,
  );

export const useEpisodeLookup = (series: SeriesEntry, episode: EpisodeEntry) => {
  const { loading: seriesLoading, entry: seriesEntry } = useSeriesLookup(series);
  const tvdbOptions = useMemo(
    () => ({ epNumber: episode.seriesEpisode, seasonNumber: episode.seriesSeason }),
    [episode.seriesEpisode, episode.seriesSeason],
  );
  const tvMazeOptions = useMemo(
    () => ({ epNum: episode.seriesEpisode, seasonNum: episode.seriesSeason }),
    [episode.seriesEpisode, episode.seriesSeason],
  );
  const { loading: tvdbLoading, entry: tvdbEntry } = useTVDBLookup(
    seriesEntry[SeriesTVDBFields.ID],
    tvdbOptions,
  );
  const { loading: tvMazeLoading, entry: tvMazeEntry } = useTVMazeLookup(
    seriesEntry[SeriesTVMazeFields.ID],
    tvMazeOptions,
  );

  const entry = useMemo(
    () =>
      toEpisodeEntry({
        ...episode,
        ...(tvdbEntry ?? {}),
        ...(tvMazeEntry ?? {}),
      }),
    [episode, tvMazeEntry, tvdbEntry],
  );

  const loading = tvdbLoading || tvMazeLoading || seriesLoading;

  return { entry, seriesEntry, loading };
};
