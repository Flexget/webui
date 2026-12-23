import { FC, useMemo, useState } from 'react';
import { css } from '@emotion/react';
import { Divider, IconButton, Menu, MenuItem, Theme } from '@mui/material';
import { MoreVert, OpenInNew } from '@mui/icons-material';
import { useSeriesLookup } from 'core/entry/lookup/series';
import { getSeriesLinks } from 'core/entry/utils';
import { Show } from '../types';
import { showToEntry } from '../utils';
import BeginDialog from './BeginDialog';
import DeleteDialog from './DeleteDialog';
import ListsDialog from './ListsDialog';

interface Props {
  show: Show;
  hasDetails: boolean;
  onToggleDetails: () => void;
  className?: string;
}

const externalIcon = (theme: Theme) => css`
  margin-left: ${theme.spacing(1)};
`;

const deleteItem = (theme: Theme) => css`
  color: ${theme.palette.error.main};
`;

const ShowMenu: FC<Props> = ({ show, hasDetails, onToggleDetails, className }) => {
  const [anchorEl, setAnchorEl] = useState<HTMLButtonElement>();
  const [dialog, setDialog] = useState<'begin' | 'lists' | 'delete'>();

  // The same lookup as the one of the card, so it is not requested again
  const { entry } = useSeriesLookup(useMemo(() => showToEntry(show), [show]));
  const links = getSeriesLinks(entry).filter(({ url }) => !!url);

  const closeMenu = () => setAnchorEl(undefined);
  const closeDialog = () => setDialog(undefined);
  const openDialog = (name: typeof dialog) => () => {
    closeMenu();
    setDialog(name);
  };

  return (
    <>
      <IconButton
        aria-label="Actions"
        aria-haspopup="menu"
        aria-expanded={!!anchorEl}
        onClick={e => setAnchorEl(e.currentTarget)}
        className={className}
      >
        <MoreVert />
      </IconButton>
      <Menu anchorEl={anchorEl} open={!!anchorEl} onClose={closeMenu}>
        <MenuItem onClick={openDialog('begin')}>Set begin…</MenuItem>
        <MenuItem onClick={openDialog('lists')}>Lists…</MenuItem>
        <MenuItem
          onClick={() => {
            closeMenu();
            onToggleDetails();
          }}
        >
          {hasDetails ? 'Show summary' : 'Show details'}
        </MenuItem>
        {!!links.length && <Divider />}
        {links.map(({ url, label }) => (
          <MenuItem
            key={label}
            component="a"
            href={url}
            target="_blank"
            rel="noreferrer noopener"
            onClick={closeMenu}
          >
            {label}
            <OpenInNew fontSize="inherit" css={externalIcon} />
          </MenuItem>
        ))}
        <Divider />
        <MenuItem onClick={openDialog('delete')} css={deleteItem}>
          Delete with history…
        </MenuItem>
      </Menu>
      <BeginDialog show={show} open={dialog === 'begin'} onClose={closeDialog} />
      <ListsDialog show={show} open={dialog === 'lists'} onClose={closeDialog} />
      <DeleteDialog show={show} open={dialog === 'delete'} onClose={closeDialog} />
    </>
  );
};

export default ShowMenu;
