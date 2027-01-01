import fetchMock from 'fetch-mock';
import { screen } from '@testing-library/react';
import { renderWithWrapper } from 'utils/tests';
import Version from './Version';

describe('core/layout/Version', () => {
  afterEach(() => {
    fetchMock.reset();
  });

  const component = <Version />;

  it('does not show icon with latest version', async () => {
    fetchMock.get('/api/server/version', {
      apiVersion: '1.1.2',
      flexgetVersion: '2.10.60',
      latestVersion: '2.10.60',
    });
    renderWithWrapper(component);
    expect(await screen.findByText('Flexget: 2.10.60')).toBeInTheDocument();
    expect(screen.queryByLabelText('flexget update available')).not.toBeInTheDocument();
  });

  it('does not show icon with latest dev version', async () => {
    fetchMock.get('/api/server/version', {
      apiVersion: '1.1.2',
      flexgetVersion: '2.10.61.dev',
      latestVersion: '2.10.60',
    });
    renderWithWrapper(component);
    expect(await screen.findByText('Flexget: 2.10.61.dev')).toBeInTheDocument();
    expect(screen.queryByLabelText('flexget update available')).not.toBeInTheDocument();
  });

  it('does show icon with a previous dev version', async () => {
    fetchMock.get('/api/server/version', {
      apiVersion: '1.1.2',
      flexgetVersion: '2.10.60.dev',
      latestVersion: '2.10.60',
    });
    renderWithWrapper(component);
    expect(await screen.findByText('Flexget: 2.10.60.dev')).toBeInTheDocument();
    expect(screen.getByLabelText('flexget update available')).toBeInTheDocument();
  });

  it('does show the icon with an old version', async () => {
    fetchMock.get('/api/server/version', {
      apiVersion: '1.1.2',
      flexgetVersion: '2.10.11',
      latestVersion: '2.10.60',
    });
    renderWithWrapper(component);
    expect(await screen.findByText('Flexget: 2.10.11')).toBeInTheDocument();
    expect(screen.getByLabelText('flexget update available')).toBeInTheDocument();
  });

  it('handles incomplete semver versions', async () => {
    fetchMock.get('/api/server/version', {
      apiVersion: '1.1.2',
      flexgetVersion: '2.10',
      latestVersion: '2.11',
    });
    renderWithWrapper(component);
    expect(await screen.findByText('Flexget: 2.10')).toBeInTheDocument();
    expect(screen.getByLabelText('flexget update available')).toBeInTheDocument();
  });
});
