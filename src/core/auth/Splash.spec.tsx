import { render } from '@testing-library/react';
import SplashScreen from 'core/auth/Splash';
import { themed } from 'utils/tests';

describe('pages/splash', () => {
  it('renders correctly', () => {
    const { container } = render(themed(<SplashScreen />));
    expect(container).toMatchSnapshot();
  });
});
