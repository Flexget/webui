import { FC } from 'react';
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  DialogContentText,
  Theme,
} from '@mui/material';
import { css } from '@emotion/react';
import { Form, Formik, FormikErrors } from 'formik';
import { dialogFields } from 'common/styles';
import TextField from 'common/inputs/formik/TextField';

interface Props {
  label: string;
  existing: string[];
  open?: boolean;
  onClose: () => void;
  onAdd: (name: string) => Promise<boolean>;
  error?: Error;
}

interface FormState {
  name: string;
}

const errorStyle = (theme: Theme) => css`
  color: ${theme.palette.error.main};
  text-align: center;
`;

const AddItemDialog: FC<Props> = ({ label, existing, open = false, onClose, onAdd, error }) => {
  const initialValues: FormState = { name: '' };

  const validate = ({ name }: FormState): FormikErrors<FormState> => {
    if (!name) return { name: 'Required' };
    if (existing.includes(name)) return { name: `A ${label} with this name already exists` };
    return {};
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
      <DialogTitle>Add {label}</DialogTitle>
      <Formik
        initialValues={initialValues}
        validate={validate}
        onSubmit={async (values, actions) => {
          if (await onAdd(values.name)) {
            actions.resetForm();
            onClose();
          }
        }}
      >
        <Form>
          <DialogContent css={dialogFields}>
            {error && <DialogContentText css={errorStyle}>{error.message}</DialogContentText>}
            <TextField id="name" label="Name" fullWidth name="name" autoFocus />
          </DialogContent>
          <DialogActions>
            <Button onClick={onClose} type="button">
              Cancel
            </Button>
            <Button type="submit" color="primary">
              Add
            </Button>
          </DialogActions>
        </Form>
      </Formik>
    </Dialog>
  );
};

export default AddItemDialog;
