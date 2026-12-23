import { FC } from 'react';
import SnackBar from '@mui/material/Snackbar';

interface Props {
  message?: string;
  clearStatus: () => void;
}

const StatusBar: FC<Props> = ({ message = '', clearStatus }) => (
  <SnackBar
    anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
    open={!!message}
    autoHideDuration={6000}
    onClose={clearStatus}
    message={<span id="message-id">{message}</span>}
    slotProps={{
      content: {
        'aria-describedby': 'message-id',
      },
    }}
  />
);

export default StatusBar;
