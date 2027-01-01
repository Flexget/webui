import { FC, useEffect } from 'react';
import { screen } from '@testing-library/react';
import { AuthContainer } from 'core/auth/hooks';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Home, PowerSettingsNew } from '@mui/icons-material';
import { useContainer } from 'unstated-next';
import { renderWithWrapper } from 'utils/tests';
import AppRoutes from './Routes';
import { registerPlugin } from '../plugins/registry';

const LoginPage: FC = () => <div>Login Page</div>;

const PrivatePage: FC = () => <div>Private Page</div>;

interface Props {
  loggedIn?: boolean;
}

registerPlugin('/home', {
  displayName: 'Home',
  icon: Home,
  component: PrivatePage,
});

registerPlugin('settings', {
  displayName: 'Settings',
  icon: PowerSettingsNew,
  cardComponent: () => <div />,
});

const TestRoutes: FC<Props> = ({ loggedIn = false }) => {
  const [, setAuth] = useContainer(AuthContainer);

  useEffect(() => {
    setAuth(loggedIn);
  }, [loggedIn, setAuth]);

  return (
    <Routes>
      <Route path="/" element={<Navigate to="/home" replace />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="*" element={<AppRoutes />} />
    </Routes>
  );
};

describe('core/routes/PrivateRoute', () => {
  it('renders correctly when logged in', async () => {
    renderWithWrapper(<TestRoutes loggedIn />);

    expect(await screen.findByText('Private Page')).toBeInTheDocument();
  });

  it('renders correctly when logged out', async () => {
    renderWithWrapper(<TestRoutes />);
    expect(await screen.findByText('Login Page')).toBeInTheDocument();
  });
});
