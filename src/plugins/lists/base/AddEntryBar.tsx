import { FC, useRef } from 'react';
import { css } from '@emotion/react';
import { useContainer } from 'unstated-next';
import { Form, Formik, FormikProps } from 'formik';
import { Alert, Button, Paper, Theme } from '@mui/material';
import { Add } from '@mui/icons-material';
import TextField from 'common/inputs/formik/TextField';
import { ListContainer } from './hooks/list';
import { useAddEntryForm } from './hooks/addEntryForm';

const bar = (theme: Theme) => css`
  padding: ${theme.spacing(2)};
  margin-bottom: ${theme.spacing(2)};
`;

const fields = (theme: Theme) => css`
  display: flex;
  flex-wrap: wrap;
  gap: ${theme.spacing(2)};
`;

const wideField = css`
  flex: 1 1 16rem;
`;

const narrowField = css`
  flex: 0 0 12rem;

  /* Stepping from 0 is of no use for a year */
  input {
    appearance: textfield;
  }
  input::-webkit-inner-spin-button,
  input::-webkit-outer-spin-button {
    appearance: none;
    margin: 0;
  }
`;

const message = (theme: Theme) => css`
  margin-top: ${theme.spacing(2)};
`;

const AddEntryBar: FC = () => {
  const [{ listId }] = useContainer(ListContainer);
  const formRef = useRef<HTMLFormElement>(null);
  // Ready for the next one right away, as there are often several to add
  const { addEntryProps, initialValues, onSubmit, loading, error } = useAddEntryForm(() =>
    formRef.current?.querySelector('input')?.focus(),
  );
  const [{ name: mainField }] = addEntryProps;

  return (
    <Paper css={bar}>
      <Formik initialValues={initialValues} onSubmit={onSubmit}>
        {({ values }: FormikProps<Record<string, string>>) => (
          <Form ref={formRef} css={fields}>
            {addEntryProps.map(({ name, label, type, Field = TextField }) => (
              <div key={name} css={type === 'number' ? narrowField : wideField}>
                <Field
                  id={name}
                  label={label}
                  name={name}
                  type={type}
                  size="small"
                  fullWidth
                  disabled={!listId}
                />
              </div>
            ))}
            <Button
              type="submit"
              variant="contained"
              startIcon={<Add />}
              disabled={loading || !listId || !values[mainField].trim()}
            >
              Add
            </Button>
          </Form>
        )}
      </Formik>
      {error && (
        <Alert severity="error" css={message}>
          {error.message}
        </Alert>
      )}
      {/* Undefined until the lists have been fetched */}
      {listId === 0 && (
        <Alert severity="info" css={message}>
          There are no lists yet. Create one with the + button above.
        </Alert>
      )}
    </Paper>
  );
};

export default AddEntryBar;
