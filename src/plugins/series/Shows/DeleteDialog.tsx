import { FC, useState } from 'react';
import { Checkbox, FormControlLabel } from '@mui/material';
import RemoveDialog from '../RemoveDialog';
import { useRemoveShow } from '../hooks/shows';
import { ShowDialogProps } from '../types';

const DeleteDialog: FC<ShowDialogProps> = ({ show, open, onClose }) => {
  const [forget, setForget] = useState(false);
  const [state, request] = useRemoveShow(show.id, forget);

  const handleClose = () => {
    setForget(false);
    onClose();
  };

  const lostLists = show.lists.length
    ? ` and removes it from list(s): ${show.lists.map(({ name }) => name).join(', ')}`
    : '';

  return (
    <RemoveDialog
      open={open}
      onClose={handleClose}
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
  );
};

export default DeleteDialog;
