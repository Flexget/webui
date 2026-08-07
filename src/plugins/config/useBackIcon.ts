import { useCallback, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useContainer } from 'unstated-next';
import { ArrowBackIos } from '@mui/icons-material';
import { AppBarContainer } from 'core/layout/AppBar/hooks';

export const useBackIcon = (to: string, enabled = true) => {
  const navigate = useNavigate();
  const onClick = useCallback(() => navigate(to), [navigate, to]);
  const icon = useMemo(() => ({ Component: ArrowBackIos, onClick, label: 'go back' }), [onClick]);
  const [, { setIcon }] = useContainer(AppBarContainer);

  useEffect(() => {
    if (!enabled) return undefined;
    setIcon(icon);
    return () => setIcon(undefined);
  }, [enabled, icon, setIcon]);
};
