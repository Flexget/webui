import { render } from '@testing-library/react';
import { router, themed } from 'utils/tests';
import { AuthContainer } from 'core/auth/hooks';
import Login from './Login';

describe('core/auth/Login', () => {
  it('renders correctly when logged in', () => {
    const { container } = render(
      <AuthContainer.Provider initialState>{router(themed(<Login />))}</AuthContainer.Provider>,
    );
    expect(container).toMatchSnapshot();
  });

  it('renders correctly when logged out', () => {
    const { container } = render(
      <AuthContainer.Provider>{router(themed(<Login />))}</AuthContainer.Provider>,
    );
    expect(container).toMatchSnapshot();
  });
});
