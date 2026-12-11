import { FC } from 'react';
import { css } from '@emotion/react';
import { Fab, Theme } from '@mui/material';
import { Add } from '@mui/icons-material';
import { useOverlayState } from 'utils/hooks';
import AddEntryDialog from './AddEntryDialog';

const fabCss = (theme: Theme) => css`
  position: absolute;
  bottom: ${theme.typography.pxToRem(parseFloat(theme.spacing(2)))};
  right: ${theme.typography.pxToRem(parseFloat(theme.spacing(2)))};
`;

const AddFab: FC = () => {
  const [isAddEntryOpen, { close: addEntryClose, open: addEntryOpen }] = useOverlayState();

  return (
    <>
      <Fab aria-label="Add" onClick={addEntryOpen} css={fabCss} color="primary">
        <Add />
      </Fab>
      <AddEntryDialog open={isAddEntryOpen} onClose={addEntryClose} />
    </>
  );
};

export default AddFab;
