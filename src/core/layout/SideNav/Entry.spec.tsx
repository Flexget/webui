import { render } from '@testing-library/react';
import { themed, router } from 'utils/tests';
import SVGIcon from '@mui/material/SvgIcon';
import Entry from './Entry';

describe('core/layout/SideNavEntry', () => {
  it('renders correctly with link', () => {
    const { container } = render(
      router(themed(<Entry Icon={SVGIcon} name="Test" path="/test" />)),
    );
    expect(container).toMatchSnapshot();
  });

  it('renders correctly without link', () => {
    const { container } = render(themed(<Entry Icon={SVGIcon} name="Test" />));
    expect(container).toMatchSnapshot();
  });
});
