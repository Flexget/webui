import { FC } from 'react';
import { MenuItem, useMediaQuery, useTheme } from '@mui/material';
import TextField, { Props as TextFieldProps } from './TextField';

interface Option {
  value: string;
  label: string;
}

type Props = TextFieldProps & {
  options: Option[];
};

const SelectField: FC<Props> = ({ options, slotProps, ...props }) => {
  const theme = useTheme();
  const native = useMediaQuery(theme.breakpoints.down('sm'));
  return (
    <TextField {...props} select slotProps={{ ...slotProps, select: { native } }}>
      {options.map(option =>
        native ? (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ) : (
          <MenuItem key={option.value} value={option.value}>
            {option.label}
          </MenuItem>
        ),
      )}
    </TextField>
  );
};

export default SelectField;
