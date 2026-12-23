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
import { useSetBegin } from '../hooks/shows';
import { Show } from '../types';

interface FormProps {
  show: Show;
  onClose: () => void;
}

const FORMATS = 'S04E01, S04, 2026-01-31 or an episode number. Leave empty for no begin.';

const BeginForm: FC<FormProps> = ({ show, onClose }) => {
  const [value, setValue] = useState(show.beginEpisode?.identifier ?? '');
  const [{ loading, error }, setBegin] = useSetBegin(show.id);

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
      <DialogTitle>Begin of {show.name}</DialogTitle>
      <DialogContent css={dialogFields}>
        <DialogContentText>
          The first episode or season to get. If the configuration of a task has a begin for the
          series, that one is used instead.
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

const Begin: FC<{ show: Show }> = ({ show }) => {
  const [isOpen, { open, close }] = useOverlayState();

  return (
    <>
      <Button size="small" onClick={open}>
        {show.beginEpisode ? `Begin: ${show.beginEpisode.identifier}` : 'Set begin'}
      </Button>
      <Dialog open={isOpen} onClose={close} fullWidth maxWidth="xs">
        <BeginForm show={show} onClose={close} />
      </Dialog>
    </>
  );
};

export default Begin;
