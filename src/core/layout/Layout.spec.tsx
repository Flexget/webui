import fetchMock from 'fetch-mock';
import { act, render } from '@testing-library/react';
import { BaseProviders } from 'utils/tests';
import Layout from './Layout';

const renderLayout = () => (
  <BaseProviders>
    <Layout>
      <div />
    </Layout>
  </BaseProviders>
);
describe('common/layout', () => {
  beforeEach(() => {
    fetchMock
      .get('/api/server/version', {
        apiVersion: '1.1.2',
        flexgetVersion: '2.10.60',
        latestVersion: '2.10.60',
      })
      .get('/api/database/plugins', ['plugin', 'another_plugin'])
      .catch();
  });

  afterEach(() => {
    fetchMock.reset();
  });

  it('renders correctly', async () => {
    const { container } = render(renderLayout());
    await act(() => Promise.resolve());
    expect(container).toMatchSnapshot();
  });
});
