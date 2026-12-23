import { FC, ReactNode } from 'react';
import { useHref } from 'react-router-dom';
import { useContainer } from 'unstated-next';
import { css } from '@emotion/react';
import {
  Card,
  CardActionArea,
  CardActions,
  CardContent,
  Collapse,
  IconButton,
  Tooltip,
  Theme,
  Typography,
} from '@mui/material';
import { Delete, PlaylistRemove } from '@mui/icons-material';
import Entry from 'core/entry/cards';
import ExpandButton from 'common/ExpandButton';
import { Link } from 'common/styles';
import { ListContainer } from 'plugins/lists/base/hooks/list';
import { useOverlayState } from 'utils/hooks';
import RemoveDialog from '../RemoveDialog';
import { useRemoveShow } from '../hooks/shows';
import { Show } from '../types';
import { showToEntry } from '../utils';
import Begin from './Begin';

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

const cardActions = (theme: Theme) => css`
  padding-left: ${theme.typography.pxToRem(parseFloat(theme.spacing(3)))};
  justify-content: space-between;
`;

const Detail: FC<{ label: string; children: ReactNode }> = ({ label, children }) => (
  <Typography variant="body2" color="textSecondary">
    <Typography variant="body2" css={heading} color="textPrimary" component="span">
      {label}:
    </Typography>{' '}
    {children}
  </Typography>
);

const RemoveButton: FC<Props> = ({ show }) => {
  const [{ lists, listId }] = useContainer(ListContainer);
  const [isOpen, { open, close }] = useOverlayState();
  const [state, request] = useRemoveShow(show.id, listId);

  const list = lists.find(({ id }) => id === listId);
  const label = list ? 'Remove from list' : 'Delete with history';
  const lostLists = show.lists.length
    ? ` and removes it from: ${show.lists.map(({ name }) => name).join(', ')}`
    : '';

  return (
    <>
      <Tooltip title={label} placement="top">
        <IconButton aria-label={label} onClick={open}>
          {list ? <PlaylistRemove /> : <Delete />}
        </IconButton>
      </Tooltip>
      <RemoveDialog
        open={isOpen}
        onClose={close}
        request={request}
        state={state}
        name={list ? `${show.name} from ${list.name}` : show.name}
        description={
          list
            ? 'The download history of the series is kept.'
            : `This deletes the download history of the series${lostLists}. The series will be back if a task still follows it.`
        }
      />
    </>
  );
};

const ShowCard: FC<Props> = ({ show }) => {
  const basePath = useHref('.');
  const [expanded, { toggle }] = useOverlayState();
  return (
    <Card css={cardCss}>
      <CardActionArea css={actionArea} component={Link} to={`${basePath}/${show.id}`}>
        <Entry entry={showToEntry(show)} css={entryCard}>
          {!!show.latestEntity && (
            <Detail label="Latest Release">
              {show.latestEntity.identifier} ({show.latestEntity.latestRelease?.quality})
            </Detail>
          )}
        </Entry>
      </CardActionArea>
      <CardActions css={cardActions}>
        <Begin show={show} />
        <span>
          <RemoveButton show={show} />
          <ExpandButton
            open={expanded}
            onClick={toggle}
            aria-label="Show more"
            aria-expanded={expanded}
          />
        </span>
      </CardActions>
      <Collapse in={expanded} timeout="auto" mountOnEnter unmountOnExit>
        <CardContent>
          {/* The card heading comes from the online lookup, this is what the series is known as */}
          <Detail label="Series name">{show.name}</Detail>
          <Detail label="Followed by">
            {show.inTasks.length ? show.inTasks.join(', ') : 'no task yet'}
          </Detail>
          {!!show.lists.length && (
            <Detail label="On lists">{show.lists.map(({ name }) => name).join(', ')}</Detail>
          )}
        </CardContent>
      </Collapse>
    </Card>
  );
};

export default ShowCard;
