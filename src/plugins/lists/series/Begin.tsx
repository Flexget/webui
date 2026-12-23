import { FC, FormEvent, useState } from 'react';
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  TextField,
} from '@mui/material';
import { dialogFields } from 'common/styles';
import { useOverlayState } from 'utils/hooks';
import { useSetBegin } from './hooks';
import { SeriesListItem } from './types';

interface FormProps {
  entry: SeriesListItem;
  onClose: () => void;
}

const FORMATS = 'S04E01, S04, 2026-01-31 or an episode number. Leave empty for no begin.';

const BeginForm: FC<FormProps> = ({ entry, onClose }) => {
  const [value, setValue] = useState(entry.begin ?? '');
  const [{ loading, error }, setBegin] = useSetBegin(entry.id);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const resp = await setBegin(value.trim() || null);
    if (resp.ok) {
      onClose();
    }
  };

  // The API only says that the validation failed
  const errorMessage = error?.status === 422 ? `Not valid. Use ${FORMATS}` : error?.message;

  return (
    <form onSubmit={handleSubmit}>
      <DialogTitle>Begin of {entry.entry.title}</DialogTitle>
      <DialogContent css={dialogFields}>
        <DialogContentText>
          The first episode or season to get. It is applied the next time a task following this list
          is run. Clearing it does not reset a begin that has already been applied.
        </DialogContentText>
        <TextField
          id="begin"
          label="Begin"
          value={value}
          onChange={e => setValue(e.target.value)}
          error={!!error}
          helperText={errorMessage ?? FORMATS}
          fullWidth
          autoFocus
        />
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} type="button">
          Cancel
        </Button>
        <Button type="submit" color="primary" disabled={loading}>
          Save
        </Button>
      </DialogActions>
    </form>
  );
};

const Begin: FC<{ entry: SeriesListItem }> = ({ entry }) => {
  const [isOpen, { open, close }] = useOverlayState();

  // The daemon does not support it
  if (entry.begin === undefined) {
    return null;
  }

  return (
    <>
      <Button size="small" onClick={open}>
        {entry.begin ? `Begin: ${entry.begin}` : 'Set begin'}
      </Button>
      <Dialog open={isOpen} onClose={close} fullWidth maxWidth="xs">
        <BeginForm entry={entry} onClose={close} />
      </Dialog>
    </>
  );
};

export default Begin;
