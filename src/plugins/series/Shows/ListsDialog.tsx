import { FC } from 'react';
import { useContainer } from 'unstated-next';
import {
  Button,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  FormControl,
  FormControlLabel,
  FormGroup,
  FormHelperText,
} from '@mui/material';
import { ListContainer } from 'plugins/lists/base/hooks/list';
import { ShowContainer, actions, useSetOnList } from '../hooks/shows';
import { Show, ShowDialogProps } from '../types';

interface CheckboxProps {
  show: Show;
  list: Show['lists'][number];
}

const ListCheckbox: FC<CheckboxProps> = ({ show, list }) => {
  const [{ loading, error }, setOnList] = useSetOnList(show.id, list);

  return (
    <FormControl error={!!error}>
      <FormControlLabel
        label={list.name}
        disabled={loading}
        control={
          <Checkbox
            checked={show.lists.some(({ id }) => id === list.id)}
            onChange={(_, checked) => setOnList(checked)}
          />
        }
      />
      {error && <FormHelperText>{error.message}</FormHelperText>}
    </FormControl>
  );
};

const ListsDialog: FC<ShowDialogProps> = ({ show, open, onClose }) => {
  const [{ lists, listId }] = useContainer(ListContainer);
  const [, dispatch] = useContainer(ShowContainer);

  const handleClose = () => {
    onClose();
    // Not until now, as the dialog would disappear together with the card
    if (listId && !show.lists.some(({ id }) => id === listId)) {
      dispatch(actions.removeShow(show.id));
    }
  };

  return (
    <Dialog open={open} onClose={handleClose} fullWidth maxWidth="xs">
      <DialogTitle>Lists of {show.name}</DialogTitle>
      <DialogContent>
        <DialogContentText>
          {lists.length
            ? 'The download history is kept when the series is removed from a list.'
            : 'There are no lists yet. Create one with the + button at the top of the page.'}
        </DialogContentText>
        <FormGroup>
          {lists.map(({ id, name }) => (
            <ListCheckbox key={id} show={show} list={{ id, name }} />
          ))}
        </FormGroup>
      </DialogContent>
      <DialogActions>
        <Button onClick={handleClose} color="primary">
          Close
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default ListsDialog;
