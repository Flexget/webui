import React, { FC } from 'react';
import { Typography, Theme } from '@mui/material';
import { css } from '@emotion/react';
import BaseCard from 'core/entry/cards/BaseCard';
import { StarRate } from '@mui/icons-material';
import { SeriesEntry } from '../fields/series';
import { getSeriesLinks } from '../utils';
import { Bullet, titleArea, ratingLine, selectableType } from './styles';
import LinkDropdown from './LinkDropdown';
import { useSeriesLookup } from '../lookup/series';

interface Props {
  entry: SeriesEntry;
  className?: string;
  children?: React.ReactNode;
  /** Shown instead of the summary */
  details?: React.ReactNode;
  /** Leaves the place of the links for a menu that is on top of the card */
  hasOwnMenu?: boolean;
}

const summary = (theme: Theme) => css`
  font-size: 1.5rem;
  font-weight: 500;
  margin-top: ${theme.typography.pxToRem(parseFloat(theme.spacing(0.5)))};
`;

// The size of an icon button at the edge
const menuSpace = css`
  flex: 0 0 2.8rem;
  height: 4rem;
`;

const SeriesCard: FC<Props> = ({ entry, className, children, details, hasOwnMenu = false }) => {
  const {
    loading,
    entry: {
      posters,
      seriesName,
      rating,
      network,
      genres = [],
      description = '',
      contentRating = '',
      ...hydratedEntry
    },
  } = useSeriesLookup(entry);

  return (
    <BaseCard
      className={className}
      images={posters}
      isPoster
      label={`${seriesName} Image`}
      loading={loading}
    >
      <div css={titleArea}>
        <Typography
          gutterBottom
          variant="h5"
          component="h2"
          color="textPrimary"
          css={selectableType}
        >
          {seriesName}
        </Typography>
        {hasOwnMenu ? (
          <div css={menuSpace} />
        ) : (
          <LinkDropdown options={getSeriesLinks(hydratedEntry)} />
        )}
      </div>
      <Typography variant="h6" color="textPrimary" css={ratingLine}>
        <StarRate color="primary" /> {typeof rating === 'number' ? rating.toFixed(1) : rating}
      </Typography>
      <Typography variant="overline" color="textSecondary">
        {network}
        {!!network && <Bullet />}
        {contentRating}
        {!!contentRating && <Bullet />}
        {genres.join(' ')}
      </Typography>
      {children}
      <Typography css={summary} variant="body1" component="h3">
        {details ? 'Details' : 'Summary'}
      </Typography>
      {details ?? (
        <Typography color="textSecondary" variant="body2">
          {description}
        </Typography>
      )}
    </BaseCard>
  );
};

export default SeriesCard;
