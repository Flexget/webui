import { screen } from '@testing-library/react';
import { matchers } from '@emotion/jest';
import fetchMock from 'fetch-mock';
import { renderWithWrapper } from 'utils/tests';
import SideNav from './index';

expect.extend(matchers);

describe('core/layout/SideNav', () => {
  beforeEach(() => {
    fetchMock
      .get('/api/server/version', {
        apiVersion: '1.1.2',
        flexgetVersion: '2.10.60',
        latestVersion: '2.10.60',
      })
      .get('/api/database/plugins', [])
      .catch();
  });

  afterEach(() => {
    fetchMock.reset();
  });

  it('renders the expanded drawer when the sidebar is open', async () => {
    renderWithWrapper(<SideNav sidebarOpen onClose={jest.fn()} />);

    expect(await screen.findByText('Flexget: 2.10.60')).toBeInTheDocument();
    expect(screen.getByRole('navigation')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Manage' })).toBeInTheDocument();
    // The drawer root has no accessible role, so locate it through the navigation landmark.
    // eslint-disable-next-line testing-library/no-node-access
    const drawer = screen.getByRole('navigation').closest('.MuiDrawer-root');
    expect(drawer).toHaveStyleRule('width', '23.8rem');
  });

  it('renders the compact drawer when the sidebar is closed', async () => {
    renderWithWrapper(<SideNav onClose={jest.fn()} />);

    expect(await screen.findByText('Flexget: 2.10.60')).toBeInTheDocument();
    expect(screen.getByRole('navigation')).toBeInTheDocument();
    // The drawer root has no accessible role, so locate it through the navigation landmark.
    // eslint-disable-next-line testing-library/no-node-access
    const drawer = screen.getByRole('navigation').closest('.MuiDrawer-root');
    expect(drawer).toHaveStyleRule('width', '6rem', {
      media: '@media (min-width:600px)',
    });
  });
});
