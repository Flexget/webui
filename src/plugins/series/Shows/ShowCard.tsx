import { FC, ReactNode, useMemo, useRef, useState } from 'react';
import { useHref } from 'react-router-dom';
import { css } from '@emotion/react';
import { Card, CardActionArea, Theme, Typography } from '@mui/material';
import SeriesCard from 'core/entry/cards/Series';
import { Link } from 'common/styles';
import { Show } from '../types';
import { showToEntry } from '../utils';
import ShowMenu from './ShowMenu';

interface Props {
  show: Show;
}

const heading = css`
  font-weight: 500;
`;

const cardCss = css`
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: start;
  height: 100%;
`;

const actionArea = css`
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
`;

const entryCard = css`
  flex: 1;
  width: 100%;
`;

// On top of the link, as actions inside of it would open the episodes as well
const menu = (theme: Theme) => css`
  position: absolute;
  top: ${theme.spacing(2)};
  right: ${theme.spacing(0.5)};
`;

const Detail: FC<{ label: string; children: ReactNode }> = ({ label, children }) => (
  <Typography variant="body2" color="textSecondary">
    <Typography variant="body2" css={heading} color="textPrimary" component="span">
      {label}:
    </Typography>{' '}
    {children}
  </Typography>
);

const ShowCard: FC<Props> = ({ show }) => {
  const basePath = useHref('.');
  const cardRef = useRef<HTMLDivElement>(null);
  // Set when showing the details, to the height the card had with the summary
  const [minHeight, setMinHeight] = useState<number>();
  const hasDetails = minHeight !== undefined;
  const entry = useMemo(() => showToEntry(show), [show]);

  const details = (
    <>
      {/* The card heading comes from the online lookup, this is what the series is known as */}
      <Detail label="Series name">{show.name}</Detail>
      <Detail label="Followed by">
        {show.inTasks.length ? show.inTasks.join(', ') : 'no task yet'}
      </Detail>
      {!!show.lists.length && (
        <Detail label="On lists">{show.lists.map(({ name }) => name).join(', ')}</Detail>
      )}
    </>
  );

  return (
    <Card css={cardCss} ref={cardRef} style={{ minHeight }}>
      <CardActionArea css={actionArea} component={Link} to={`${basePath}/${show.id}`}>
        <SeriesCard
          entry={entry}
          css={entryCard}
          details={hasDetails ? details : undefined}
          hasOwnMenu
        >
          {!!show.latestEntity && (
            <Detail label="Latest Release">
              {show.latestEntity.identifier} ({show.latestEntity.latestRelease?.quality})
            </Detail>
          )}
          {!!show.beginEpisode && <Detail label="Begin">{show.beginEpisode.identifier}</Detail>}
        </SeriesCard>
      </CardActionArea>
      <ShowMenu
        css={menu}
        show={show}
        hasDetails={hasDetails}
        onToggleDetails={() => setMinHeight(hasDetails ? undefined : cardRef.current?.offsetHeight)}
      />
    </Card>
  );
};

export default ShowCard;
