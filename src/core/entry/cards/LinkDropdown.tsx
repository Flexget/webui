import React, { FC, useState, useCallback } from 'react';
import { MoreVert } from '@mui/icons-material';
import { IconButton, Menu, MenuItem } from '@mui/material';

interface Option {
  label: string;
  url?: string;
}

interface Props {
  options: Option[];
}

const LinkDropdown: FC<Props> = ({ options }) => {
  const [anchorEl, setAnchorEl] = useState<HTMLButtonElement>();

  const handleClick = useCallback((event: React.MouseEvent<HTMLButtonElement>) => {
    // The card can be a link: without both of these the browser follows it, reloading the app
    event.preventDefault();
    event.stopPropagation();
    setAnchorEl(event.currentTarget);
  }, []);

  const handleClose = useCallback(() => setAnchorEl(undefined), []);

  const handleMenuClick = useCallback((event: React.MouseEvent) => event.stopPropagation(), []);

  return (
    <>
      <IconButton edge="end" onClick={handleClick}>
        <MoreVert />
      </IconButton>
      <Menu anchorEl={anchorEl} open={!!anchorEl} onClose={handleClose} onClick={handleMenuClick}>
        {options.map(
          ({ label, url }) =>
            !!url && (
              <MenuItem
                key={url}
                component="a"
                href={url}
                target="_blank"
                rel="noreferrer noopener"
              >
                {label}
              </MenuItem>
            ),
        )}
      </Menu>
    </>
  );
};
export default LinkDropdown;
