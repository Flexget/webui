import { FC } from 'react';
import { useFormikContext } from 'formik';
import { Autocomplete, TextField, TextFieldProps, Typography } from '@mui/material';
import { apiUrl, useCachedLookup } from 'core/entry/lookup/cache';
import { useDebounce } from 'utils/hooks';
import { AddSeriesValues, SeriesSuggestion } from '../types';

const MIN_QUERY_LENGTH = 2; // There are series such as ER and 24
const LOOKUP_PATH = apiUrl('/series_list/lookup/');

const toSuggestions = (suggestions: SeriesSuggestion[]) => suggestions;

// Suggestions are optional: when the lookup fails, or the daemon does not have it, this is a plain text field
const useSuggestions = (value: string, picked?: SeriesSuggestion) => {
  const name = value.trim();
  const query = useDebounce(name, 300);
  const isSearchable = name.length >= MIN_QUERY_LENGTH && name !== picked?.title;
  const isTyping = query !== name;
  const { entry, loading } = useCachedLookup<SeriesSuggestion[], SeriesSuggestion[]>(
    'series-list-lookup',
    LOOKUP_PATH,
    { query },
    toSuggestions,
    isSearchable && !isTyping,
  );
  const isPending = isSearchable && (isTyping || loading);

  // Never show suggestions for an earlier name, they would be easy to pick by accident
  return { options: isSearchable && !isPending ? (entry ?? []) : [], loading: isPending };
};

const SeriesNameField: FC<TextFieldProps & { name: string }> = ({
  id,
  name,
  size,
  disabled,
  ...props
}) => {
  const { values, setFieldValue, setValues, submitForm } = useFormikContext<AddSeriesValues>();
  const { options, loading } = useSuggestions(values.seriesName, values.picked);

  return (
    <Autocomplete<SeriesSuggestion, false, false, true>
      id={id}
      size={size}
      disabled={disabled}
      freeSolo
      options={options}
      loading={loading}
      // The API has already matched these, also by other means than the title
      filterOptions={o => o}
      getOptionLabel={option => (typeof option === 'string' ? option : option.title)}
      value={null}
      inputValue={values.seriesName}
      onInputChange={(_, value) => setFieldValue(name, value)}
      onChange={async (_, option) => {
        if (option && typeof option !== 'string') {
          // Fill in the fields as well, they are left for editing if adding fails
          await setValues({
            seriesName: option.title,
            seriesYear: option.year ?? '',
            picked: option,
          });
          submitForm();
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
