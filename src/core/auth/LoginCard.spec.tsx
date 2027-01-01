import { fireEvent, screen, waitFor } from '@testing-library/react';
import fetchMock from 'fetch-mock';
import { AuthContainer } from 'core/auth/hooks';
import { renderWithWrapper } from 'utils/tests';
import LoginCard from './LoginCard';

const TestLogin = () => {
  const [loggedIn] = AuthContainer.useContainer();

  return (
    <>
      <div aria-label="login-state">{`${loggedIn}`}</div>
      <LoginCard />
    </>
  );
};

describe('core/Login/LoginCard', () => {
  beforeEach(() => {
    fetchMock.post('/api/auth/login', {}).catch();
  });

  afterEach(() => {
    fetchMock.reset();
  });

  it('should call handleSubmit on submit', async () => {
    renderWithWrapper(<TestLogin />);
    expect(screen.getByLabelText('login-state')).toHaveTextContent('false');

    fireEvent.click(screen.getByRole('button', { name: 'Login' }));
    await waitFor(() => expect(screen.getByLabelText('login-state')).toHaveTextContent('true'));
  });
});
