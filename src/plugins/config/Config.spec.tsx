import { FC } from 'react';
import fetchMock from 'fetch-mock';
import { cleanup, fireEvent, waitFor } from '@testing-library/react';
import { renderWithWrapper } from 'utils/tests';
import AppBar from 'core/layout/AppBar';
import { Method } from 'utils/fetch';
import { TaskContainer } from 'plugins/tasks/hooks';
import Config from './Config';

const TestConfig: FC = () => {
  return (
    <TaskContainer.Provider>
      <AppBar toggleSidebar={jest.fn()} />
      <Config />
    </TaskContainer.Provider>
  );
};
const config = `
web_server: yes
tasks: []
`;

describe('plugins/config/Config', () => {
  beforeEach(() => {
    fetchMock
      .get('/api/server/raw_config', {
        rawConfig: btoa(config),
      })
      .post('/api/server/raw_config', {
        message: 'Success',
      })
      .get('/api/variables', {})
      .get('/api/tasks', [])
      .get('/api/schema', {
        schemas: [],
      })
      .put('/api/variables', {})
      .catch();
  });

  afterEach(() => {
    cleanup();
    fetchMock.reset();
  });

  it('should have title Config Editor', () => {
    const { queryByText } = renderWithWrapper(<TestConfig />);

    expect(queryByText('Config Editor', { selector: 'h6' })).toBeInTheDocument();
  });

  it('should switch be in config mode ', () => {
    const { queryByText } = renderWithWrapper(<TestConfig />);

    expect(queryByText('Save Config')).toBeInTheDocument();
    expect(queryByText('Load Variables')).toBeInTheDocument();
  });

  it('clicking save config to call api', async () => {
    const { findByText } = renderWithWrapper(<TestConfig />);

    await waitFor(() => expect(fetchMock.called('/api/server/raw_config')).toBeTrue());

    const buttonText = await findByText('Save Config');
    const saveButton = buttonText.closest('button');
    expect(saveButton).toBeInTheDocument();
    if (saveButton) {
      fireEvent.click(saveButton);
    }

    await waitFor(() => expect(fetchMock.called('/api/tasks')).toBeTrue());
    expect(fetchMock.called('/api/server/raw_config', { method: Method.Post })).toBeTrue();
  });

  it('clicking load variables should switch to variables mode', async () => {
    const { findByText } = renderWithWrapper(<TestConfig />);

    await waitFor(() => expect(fetchMock.called('/api/server/raw_config')).toBeTrue());

    const loadButton = (await findByText('Load Variables')).closest('button');
    if (loadButton) {
      fireEvent.click(loadButton);
    }

    expect(await findByText('Save Variables')).toBeInTheDocument();
    expect(await findByText('Load Config')).toBeInTheDocument();
  });

  it('clicking save variables should call api', async () => {
    const { findByText } = renderWithWrapper(<TestConfig />);

    await waitFor(() => expect(fetchMock.called('/api/server/raw_config')).toBeTrue());

    const loadButton = (await findByText('Load Variables')).closest('button');
    if (loadButton) {
      fireEvent.click(loadButton);
    }

    const buttonText = await findByText('Save Variables');
    const saveButton = buttonText.closest('button');
    expect(saveButton).toBeInTheDocument();
    if (saveButton) {
      fireEvent.click(saveButton);
    }

    await waitFor(() =>
      expect(fetchMock.called('/api/variables', { method: Method.Put })).toBeTrue(),
    );
  });
});
