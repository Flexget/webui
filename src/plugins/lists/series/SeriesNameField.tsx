import { FC } from 'react';
import { useFormikContext } from 'formik';
import { Autocomplete, TextField, TextFieldProps, Typography } from '@mui/material';
import { apiUrl, useCachedLookup } from 'core/entry/lookup/cache';
import { useDebounce } from 'utils/hooks';
import { AddSeriesValues, SeriesSuggestion } from './types';

const MIN_QUERY_LENGTH = 2; // There are series such as ER and 24
const LOOKUP_PATH = apiUrl('/series_list/lookup/');

const toSuggestions = (suggestions: SeriesSuggestion[]) => suggestions;

// Suggestions are optional: when the lookup fails, or the daemon does not have it, this is a plain text field
const useSuggestions = (name: string, picked?: SeriesSuggestion) => {
  const query = useDebounce(name.trim(), 300);
  // The debounced query outlives the name when the form is reset
  const isLongEnough = Math.min(name.trim().length, query.length) >= MIN_QUERY_LENGTH;
  const enabled = isLongEnough && query !== picked?.title;
  const { entry, loading } = useCachedLookup<SeriesSuggestion[], SeriesSuggestion[]>(
    'series-list-lookup',
    LOOKUP_PATH,
    { query },
    toSuggestions,
    enabled,
  );

  return { options: enabled ? (entry ?? []) : [], loading };
};

const SeriesNameField: FC<TextFieldProps & { name: string }> = ({ id, name, ...props }) => {
  const { values, setFieldValue } = useFormikContext<AddSeriesValues>();
  const { options, loading } = useSuggestions(values.seriesName, values.picked);

  return (
    <Autocomplete<SeriesSuggestion, false, false, true>
      id={id}
      freeSolo
      options={options}
      loading={loading}
      // The API has already matched these, also by other means than the title
      filterOptions={o => o}
      getOptionLabel={option => (typeof option === 'string' ? option : option.title)}
      value={null}
      inputValue={values.seriesName}
      onInputChange={(_, value) => setFieldValue(name, value)}
      onChange={(_, option) => {
        if (option && typeof option !== 'string') {
          setFieldValue('seriesYear', option.year ?? '');
          setFieldValue('picked', option);
        }
      }}
      renderOption={(optionProps, { title, year, provider, seriesIdentifiers }) => (
        <li {...optionProps} key={JSON.stringify(seriesIdentifiers)}>
          <span>{year ? `${title} (${year})` : title}</span>
          <Typography variant="caption" color="textSecondary" sx={{ marginLeft: 'auto', pl: 1 }}>
            {provider}
          </Typography>
        </li>
      )}
      renderInput={params => <TextField {...params} {...props} name={name} />}
    />
  );
};

export default SeriesNameField;
