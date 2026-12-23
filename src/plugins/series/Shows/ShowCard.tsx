import { FC, ReactNode, useState } from 'react';
import { useHref } from 'react-router-dom';
import { css } from '@emotion/react';
import {
  Button,
  Card,
  CardActionArea,
  CardActions,
  CardContent,
  Checkbox,
  Collapse,
  FormControlLabel,
  Theme,
  Typography,
} from '@mui/material';
import { Delete } from '@mui/icons-material';
import Entry from 'core/entry/cards';
import ExpandButton from 'common/ExpandButton';
import { Link } from 'common/styles';
import { useOverlayState } from 'utils/hooks';
import RemoveDialog from '../RemoveDialog';
import { useRemoveShow } from '../hooks/shows';
import { Show } from '../types';
import { showToEntry } from '../utils';
import Begin from './Begin';
import Lists from './Lists';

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

const deleteButton = (theme: Theme) => css`
  margin-top: ${theme.spacing(1)};
`;

const Detail: FC<{ label: string; children: ReactNode }> = ({ label, children }) => (
  <Typography variant="body2" color="textSecondary">
    <Typography variant="body2" css={heading} color="textPrimary" component="span">
      {label}:
    </Typography>{' '}
    {children}
  </Typography>
);

const DeleteButton: FC<Props> = ({ show }) => {
  const [isOpen, { open, close }] = useOverlayState();
  const [forget, setForget] = useState(false);
  const [state, request] = useRemoveShow(show.id, forget);

  const handleOpen = () => {
    setForget(false);
    open();
  };

  const lostLists = show.lists.length
    ? ` and removes it from list(s): ${show.lists.map(({ name }) => name).join(', ')}`
    : '';

  return (
    <>
      <Button size="small" startIcon={<Delete />} onClick={handleOpen} css={deleteButton}>
        Delete with history
      </Button>
      <RemoveDialog
        open={isOpen}
        onClose={close}
        request={request}
        state={state}
        name={show.name}
        description={`This deletes the download history of the series${lostLists}. The series will be back if a task still follows it.`}
      >
        <FormControlLabel
          label="Also forget the downloads, so that they can be downloaded again"
          control={<Checkbox checked={forget} onChange={(_, checked) => setForget(checked)} />}
        />
      </RemoveDialog>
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
        <span>
          <Begin show={show} />
          <Lists show={show} />
        </span>
        <ExpandButton
          open={expanded}
          onClick={toggle}
          aria-label="Show more"
          aria-expanded={expanded}
        />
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
          <DeleteButton show={show} />
        </CardContent>
      </Collapse>
    </Card>
  );
};

export default ShowCard;
