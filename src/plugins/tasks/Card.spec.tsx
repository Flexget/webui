import fetchMock from 'fetch-mock';
import { screen } from '@testing-library/react';
import { renderWithWrapper } from 'utils/tests';
import Card from './Card';

describe('plugins/tasks/Card', () => {
  const lastExecutionTime = new Date(2020, 4, 12);

  beforeEach(() => {
    fetchMock
      .get('glob:/api/tasks/status?*', [
        {
          id: 2,
          name: 'task',
          lastExecutionTime: lastExecutionTime.toISOString(),
        },
      ])
      .get('glob:/api/tasks/queue', [
        {
          id: 1,
          name: 'task',
          currentPhase: 'phase',
          currentPlugin: 'plugin',
        },
      ])
      .catch();
  });

  afterEach(() => {
    fetchMock.reset();
  });

  it('should render task queue quanity', async () => {
    renderWithWrapper(<Card />);

    expect(await screen.findByText('1 in Queue')).toBeInTheDocument();
  });

  it('should have the right plugin executing', async () => {
    renderWithWrapper(<Card />);

    const el = await screen.findByText(': task', { selector: 'p' });
    expect(el).toHaveTextContent('Currently Executing: task');
  });

  it('should display last task execution properly', async () => {
    renderWithWrapper(<Card />);

    const el = await screen.findByText(/^: task \(/, { selector: 'p' });
    expect(el).toHaveTextContent('Last Task Execution');
    expect(el).toBeInTheDocument();
    expect(el).toHaveTextContent(`: task (${lastExecutionTime.toLocaleString()})`);
  });
});
