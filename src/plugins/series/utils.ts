import { RawEntry } from 'core/entry/types';
import { SeriesEntry, TVDBFields, TVMazeFields, TraktFields } from 'core/entry/fields/series';
import { toSeriesEntry } from 'core/entry/utils';
import { Show, Episode } from './types';

export const showToEntry = (show: Show): SeriesEntry =>
  toSeriesEntry({
    title: show.name,
    originalUrl: '',
    quality: 'unknown',
    seriesName: show.name,
    // The card's lookups know these identifiers by different names than the API
    [TVDBFields.ID]: show.identifiers.tvdbId,
    [TVMazeFields.ID]: show.identifiers.tvmazeId,
    [TraktFields.ID]: show.identifiers.traktShowId,
  });

export const episodeToEntry = (show: Show, episode: Episode): RawEntry => ({
  title: episode.identifier,
  originalUrl: '',
  quality: 'unknown',
  seriesName: show.name,
  seriesSeason: episode.season,
  seriesEpisode: episode.number,
  seriesId: episode.identifier,
});
