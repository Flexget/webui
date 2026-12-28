import { FC, useRef, useState } from 'react';
import { css } from '@emotion/react';
import { useContainer } from 'unstated-next';
import { Form, Formik } from 'formik';
import { Alert, Button, MenuItem, Paper, TextField as SelectField, Theme } from '@mui/material';
import { Add } from '@mui/icons-material';
import TextField from 'common/inputs/formik/TextField';
import { ALL_LISTS, ListContainer } from 'plugins/lists/base/hooks/list';
import { useAddShow } from '../hooks/shows';
import { AddSeriesValues, AddShowRequest, Show } from '../types';
import SeriesNameField from './SeriesNameField';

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

interface Similar {
  request: Extract<AddShowRequest, { seriesName: string }>;
  shows: Pick<Show, 'id' | 'name'>[];
}

const initialValues: AddSeriesValues = { seriesName: '', seriesYear: '' };

const toRequest = ({ seriesName, seriesYear, picked }: AddSeriesValues): Similar['request'] => {
  // The picked series is not what is being added, if its name or year was edited afterwards
  const isPicked = picked?.title === seriesName && (!picked.year || picked.year === seriesYear);

  return {
    seriesName,
    // The API rejects empty values, so fields left blank have to be omitted
    ...(seriesYear !== '' && { seriesYear }),
    ...(isPicked && { seriesIdentifiers: picked.seriesIdentifiers }),
  };
};

const AddSeriesBar: FC = () => {
  const [{ lists, listId, isFetched }] = useContainer(ListContainer);
  const [chosenId, setChosenId] = useState<number>();
  // Falls back to the first list when all of the series are shown
  const isAll = listId === ALL_LISTS;
  const targetId = isAll ? (chosenId ?? lists[0]?.id) : listId;
  const formRef = useRef<HTMLFormElement>(null);
  const [{ loading, error }, addShow] = useAddShow(targetId);
  const [similar, setSimilar] = useState<Similar>();

  const add = async (request: AddShowRequest, resetForm: () => void) => {
    setSimilar(undefined);
    const resp = await addShow(request);
    if (resp.ok) {
      resetForm();
      // Ready for the next one right away, as there are often several to add
      formRef.current?.querySelector('input')?.focus();
    } else if ('seriesName' in request) {
      const { similar: shows } = resp.data as { similar?: Similar['shows'] };
      setSimilar(shows && { request, shows });
    }
  };

  return (
    <Paper css={bar}>
      <Formik
        initialValues={initialValues}
        onSubmit={(values, { resetForm }) => add(toRequest(values), resetForm)}
      >
        {({ values, resetForm }) => (
          <>
            <Form ref={formRef} css={fields}>
              <div css={wideField}>
                <SeriesNameField
                  id="seriesName"
                  label="Series Name"
                  name="seriesName"
                  size="small"
                  fullWidth
                  disabled={!targetId}
                />
              </div>
              <div css={narrowField}>
                <TextField
                  id="seriesYear"
                  label="Year"
                  name="seriesYear"
                  type="number"
                  size="small"
                  fullWidth
                  disabled={!targetId}
                />
              </div>
              {isAll && !!targetId && (
                <div css={narrowField}>
                  <SelectField
                    id="targetList"
                    label="Add to List"
                    value={targetId}
                    onChange={e => setChosenId(Number(e.target.value))}
                    select
                    size="small"
                    fullWidth
                  >
                    {lists.map(({ id, name }) => (
                      <MenuItem key={id} value={id}>
                        {name}
                      </MenuItem>
                    ))}
                  </SelectField>
                </div>
              )}
              <Button
                type="submit"
                variant="contained"
                startIcon={<Add />}
                disabled={loading || !targetId || !values.seriesName.trim()}
              >
                Add
              </Button>
            </Form>
            {error && (
              <Alert severity={similar ? 'warning' : 'error'} css={message}>
                {error.message}
                {similar && (
                  <div>
                    {similar.shows.map(({ id, name }) => (
                      <Button
                        key={id}
                        size="small"
                        onClick={() =>
                          add(
                            {
                              seriesId: id,
                              seriesIdentifiers: similar.request.seriesIdentifiers,
                            },
                            resetForm,
                          )
                        }
                      >
                        Use {name}
                      </Button>
                    ))}
                    <Button
                      size="small"
                      onClick={() => add({ ...similar.request, allowSimilar: true }, resetForm)}
                    >
                      Add as a different series
                    </Button>
                  </div>
                )}
              </Alert>
            )}
          </>
        )}
      </Formik>
      {isFetched && !lists.length && (
        <Alert severity="info" css={message}>
          There are no lists yet. Create one with the + button above to add series.
        </Alert>
      )}
    </Paper>
  );
};

export default AddSeriesBar;
