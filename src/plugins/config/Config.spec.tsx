import { FC, useEffect, useRef } from 'react';
import fetchMock from 'fetch-mock';
import { fireEvent, waitFor, screen } from '@testing-library/react';
import { useNavigate, Routes, Route } from 'react-router-dom';
import { renderWithWrapper } from 'utils/tests';
import AppBar from 'core/layout/AppBar';
import { Method } from 'utils/fetch';
import { TaskContainer } from 'plugins/tasks/hooks';
import Config from './Config';

interface Props {
  path: string;
}

const TestConfig: FC<Props> = ({ path }) => {
  const navigate = useNavigate();
  // Only navigate once on mount - re-running this on every re-render (e.g.
  // after a later in-test click navigates elsewhere) would stomp it back to
  // the initial `path`.
  const navigated = useRef(false);
  useEffect(() => {
    if (navigated.current) return;
    navigated.current = true;
    navigate(path);
  }, [path, navigate]);

  return (
    <TaskContainer.Provider>
      <AppBar toggleSidebar={jest.fn()} />
      <Routes>
        <Route path="/config/*" element={<Config />} />
      </Routes>
    </TaskContainer.Provider>
  );
};

const config = `
web_server: yes
tasks:
  my-task:
    rss: http://example.com/feed
  other-task:
    rss: http://example.com/other
templates:
  my-template:
    rss: http://example.com/feed
`;

const decodePostedConfig = () => {
  const call = fetchMock.lastCall('/api/server/raw_config', { method: Method.Post });
  const body = JSON.parse((call?.[1]?.body as string) ?? '{}');
  return atob(body.raw_config);
};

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
      .put('/api/variables', {})
      .get('/api/tasks', [])
      .get('/api/schema', { schemas: [] })
      .get('glob:/api/schema/plugins*', {
        id: 'http://localhost/api/schema/plugins?interface=task',
      })
      .catch();
  });

  afterEach(() => {
    fetchMock.reset();
  });

  it('lists the top-level config sections plus Full config and Variables', async () => {
    renderWithWrapper(<TestConfig path="/config" />);

    expect(await screen.findByText('Config Editor', { selector: 'h6' })).toBeInTheDocument();
    expect(await screen.findByText('Full config')).toBeInTheDocument();
    expect(await screen.findByText('Variables')).toBeInTheDocument();
    expect(await screen.findByText('web_server')).toBeInTheDocument();
    expect(await screen.findByText('tasks')).toBeInTheDocument();
    expect(await screen.findByText('templates')).toBeInTheDocument();
  });

  it('saves the full config from /config/full', async () => {
    renderWithWrapper(<TestConfig path="/config/full" />);

    const saveButton = await screen.findByRole('button', { name: 'Save Config' });
    fireEvent.click(saveButton);

    await waitFor(() => expect(fetchMock.called('/api/tasks')).toBeTrue());
    expect(fetchMock.called('/api/server/raw_config', { method: Method.Post })).toBeTrue();
  });

  it('saves variables from /config/variables', async () => {
    renderWithWrapper(<TestConfig path="/config/variables" />);

    const saveButton = await screen.findByRole('button', { name: 'Save Variables' });
    fireEvent.click(saveButton);

    await waitFor(() =>
      expect(fetchMock.called('/api/variables', { method: Method.Put })).toBeTrue(),
    );
  });

  it('edits a plain section without disturbing the rest of the document', async () => {
    renderWithWrapper(<TestConfig path="/config/web_server" />);

    const saveButton = await screen.findByRole('button', { name: 'Save' });
    fireEvent.click(saveButton);

    await waitFor(() =>
      expect(fetchMock.called('/api/server/raw_config', { method: Method.Post })).toBeTrue(),
    );
    const posted = decodePostedConfig();
    expect(posted).toContain('my-task');
    expect(posted).toContain('my-template');
  });

  it('shows the task list and the editor for an open task side by side', async () => {
    renderWithWrapper(<TestConfig path="/config/tasks/my-task" />);

    expect(await screen.findByText('Save')).toBeInTheDocument();
    // the list is still visible next to the editor, not swapped out for it
    expect(await screen.findByText('my-task')).toBeInTheDocument();
    expect(await screen.findByText('other-task')).toBeInTheDocument();
  });

  it('selecting a task from the list opens its editor without leaving the list', async () => {
    renderWithWrapper(<TestConfig path="/config/tasks" />);

    expect(await screen.findByText('Select a task to edit')).toBeInTheDocument();

    const link = await screen.findByRole('link', { name: 'my-task' });
    fireEvent.click(link);

    expect(await screen.findByText('Save')).toBeInTheDocument();
    expect(screen.queryByText('Select a task to edit')).not.toBeInTheDocument();
    // the list stays on screen next to the now-open editor
    expect(await screen.findByText('other-task')).toBeInTheDocument();
  });

  it('adds a new task from the tasks item picker', async () => {
    renderWithWrapper(<TestConfig path="/config/tasks" />);

    fireEvent.click(await screen.findByRole('button', { name: 'Add new task' }));

    const nameField = await screen.findByLabelText('Name');
    fireEvent.change(nameField, { target: { value: 'new-task' } });

    const addButton = await screen.findByRole('button', { name: 'Add' });
    fireEvent.click(addButton);

    await waitFor(() =>
      expect(fetchMock.called('/api/server/raw_config', { method: Method.Post })).toBeTrue(),
    );
    expect(decodePostedConfig()).toContain('new-task');
  });

  it('removes a task from the tasks item picker', async () => {
    renderWithWrapper(<TestConfig path="/config/tasks" />);

    await screen.findByText('my-task');
    const removeButtons = await screen.findAllByLabelText('remove');
    fireEvent.click(removeButtons[0]);

    const confirmButton = await screen.findByRole('button', { name: 'Remove' });
    fireEvent.click(confirmButton);

    await waitFor(() =>
      expect(fetchMock.called('/api/server/raw_config', { method: Method.Post })).toBeTrue(),
    );
    const posted = decodePostedConfig();
    expect(posted).not.toContain('my-task');
    expect(posted).toContain('my-template');
  });
});
