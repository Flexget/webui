import { FC } from 'react';
import LinearProgress from '@mui/material/LinearProgress';
import { css } from '@emotion/react';
import { useContainer } from 'unstated-next';
import { StatusContainer } from './hooks';

const isLoading = (obj: Record<string, boolean>) =>
  Object.values(obj).reduce((agg, loading) => agg || loading, false);

// Positioned absolutely so it overlays the bottom edge of the app bar
// instead of taking up layout height - otherwise the page content below
// shifts by a few pixels every time a request starts or finishes.
const bar = css`
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
`;

const LoadingBar: FC = () => {
  const [{ loading }] = useContainer(StatusContainer);

  if (isLoading(loading)) {
    return <LinearProgress variant="query" color="secondary" css={bar} />;
  }
  return null;
};
export default LoadingBar;
