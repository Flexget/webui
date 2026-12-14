import { useMemo } from 'react';
import { TMDBFields, RawMovieFields, IMDBFields, TraktFields, MovieEntry } from '../fields/movies';
import { toMovieEntry } from '../utils';
import { apiUrl, useCachedLookup } from './cache';

export interface TMDBOptions {
  title?: string;
  imdbId?: string | number;
  tmdbId?: string | number;
  language?: string;
  year?: number;
  includePosters?: boolean;
  includeBackdrops?: boolean;
}

interface TMDBImageURL extends Record<string, string> {
  original: string;
}
interface TMDBImage {
  height: number;
  width: number;
  urls: TMDBImageURL;
}

interface TMDBMovie {
  id: number;
  homepage: string;
  imdbId: string;
  name: string;
  originalName: string;
  year: number;
  runtime: number;
  overview: string;
  genres: string[];
  rating: number;
  votes: number;
  posters?: TMDBImage[];
  backdrops?: TMDBImage[];
}

const tmdbToFields = (movie: TMDBMovie): RawMovieFields => ({
  movieName: movie.name,
  movieYear: movie.year,
  [TMDBFields.OriginalName]: movie.originalName,
  [TMDBFields.Genres]: movie.genres,
  [TMDBFields.Posters]: movie.posters?.map(({ urls }) => urls.original),
  [TMDBFields.Backdrops]: movie.backdrops?.map(({ urls }) => urls.original),
  [TMDBFields.Rating]: movie.rating,
  [TMDBFields.Votes]: movie.votes,
  [TMDBFields.Url]: `https://www.themoviedb.org/movie/${movie.id}`,
  [TMDBFields.Runtime]: movie.runtime,
  [TMDBFields.ID]: movie.id,
  [TMDBFields.Description]: movie.overview,
  [IMDBFields.ID]: movie.imdbId,
});

export const useTMDBLookup = (options: TMDBOptions, enabled = true) =>
  useCachedLookup<TMDBMovie, RawMovieFields>(
    'tmdb',
    apiUrl('/tmdb/movies'),
    options as Record<string, unknown>,
    tmdbToFields,
    enabled,
  );

interface TraktOptions {
  title?: string;
  traktId?: string | number;
  traktSlug?: string;
  tmdbId?: string;
  imdbId?: string;
  year?: number;
  includeActors?: boolean;
  includeTranslations?: boolean;
}

interface TraktMovie {
  id: number;
  homepage: string;
  imdbId: string;
  tmdbId: string;
  slug: string;
  title: string;
  year: number;
  runtime: number;
  overview: string;
  genres: string[];
  rating: number;
  votes: number;
}

const traktToFields = (movie: TraktMovie): RawMovieFields => ({
  movieName: movie.title,
  movieYear: movie.year,
  [TraktFields.Genres]: movie.genres,
  [TraktFields.Rating]: movie.rating,
  [TraktFields.Votes]: movie.votes,
  [TraktFields.Url]: movie.slug ? `https://trakt.tv/movies/${movie.slug}` : undefined,
  [TraktFields.Runtime]: movie.runtime,
  [TraktFields.ID]: movie.id,
  [TraktFields.Description]: movie.overview,
  [IMDBFields.ID]: movie.imdbId,
  [TMDBFields.ID]: movie.tmdbId,
});

export const useTraktLookup = (options: TraktOptions, enabled = true) =>
  useCachedLookup<TraktMovie, RawMovieFields>(
    'trakt',
    apiUrl('/trakt/movies'),
    options as Record<string, unknown>,
    traktToFields,
    enabled,
  );

export const useMovieLookup = (movie: MovieEntry) => {
  const tmdbOptions = useMemo(
    () => ({
      title: movie.movieName,
      imdbId: movie[IMDBFields.ID],
      tmdbId: movie[TMDBFields.ID],
      includePosters: true,
      includeBackdrops: true,
    }),
    [movie],
  );

  const traktOptions = useMemo(
    () => ({
      title: movie.movieName,
      traktId: movie[TraktFields.ID],
    }),
    [movie],
  );

  const { settled: tmdbSettled, entry: tmdbEntry } = useTMDBLookup(tmdbOptions);
  const needsTrakt = tmdbSettled && !tmdbEntry;
  const { settled: traktSettled, entry: traktEntry } = useTraktLookup(
    traktOptions,
    needsTrakt,
  );

  const entry = useMemo(
    () =>
      toMovieEntry({
        ...movie,
        ...(traktEntry ?? {}),
        ...(tmdbEntry ?? {}),
      }),
    [movie, tmdbEntry, traktEntry],
  );

  const loading = !tmdbSettled || (needsTrakt && !traktSettled);

  return { loading, entry };
};
