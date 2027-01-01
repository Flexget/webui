import { fireEvent, screen } from '@testing-library/react';
import { ReadyState } from 'core/api';
import { renderWithWrapper } from 'utils/tests';
import * as hooks from './hooks';
import Execute from './Execute';
import { Status, Phase, Progress, Summary } from './types';

const tasks = [
  {
    id: 1,
    name: 'something',
  },
];

type Row = [string, Progress[], Summary, string];

const testData: Row[] = [
  [
    'empty',
    [],
    {
      accepted: 1,
      rejected: 2,
      failed: 3,
      undecided: 4,
      aborted: false,
    },

    'Phase: Processing -',
  ],
  [
    'running',
    [{ status: Status.Running, phase: Phase.Input, plugin: 'trakt', percent: 25 }],
    {
      aborted: true,
      abortReason: 'A bug',
    },
    'Phase: Gathering Entries - trakt',
  ],
];

describe('plugins/tasks/Execute', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('disconnected', () => {
    it('should render execute button', () => {
      renderWithWrapper(<Execute tasks={tasks} />);

      expect(screen.getByRole('button', { name: 'Execute' })).toBeInTheDocument();
    });

    it('should open the dialog if you click the button', () => {
      renderWithWrapper(<Execute tasks={tasks} />);
      const button = screen.getByRole('button', { name: 'Execute' });

      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      fireEvent.click(button);

      expect(screen.getByRole('dialog')).toBeInTheDocument();
    });
  });

  describe('connected', () => {
    describe.each(testData)('%s', (_, progress, summary, phaseString) => {
      beforeEach(() => {
        jest.spyOn(hooks, 'useExecuteTaskStream').mockReturnValue([
          {
            state: {
              tasks: {
                1: {
                  id: 1,
                  name: 'something',
                  progress,
                  summary,
                },
              },
              selectedTask: 1,
            },
            readyState: ReadyState.Open,
          },
          {
            execute: jest.fn(),
            setTask: jest.fn(),
          },
        ]);
      });

      it('should render tabs', () => {
        renderWithWrapper(<Execute tasks={tasks} />);

        expect(screen.getByRole('tablist')).toBeInTheDocument();

        expect(screen.queryByRole('tab')).toHaveTextContent('something');
      });

      it('should  have have the phase', () => {
        renderWithWrapper(<Execute tasks={tasks} />);

        expect(screen.getByText(phaseString)).toBeInTheDocument();
      });

      if (summary.aborted) {
        it('should render aborted text', () => {
          renderWithWrapper(<Execute tasks={tasks} />);

          expect(screen.getByText('Aborted!!')).toBeInTheDocument();
          expect(screen.getByText(`Reason: ${summary.abortReason}`)).toBeInTheDocument();
          expect(screen.queryByText(`Accepted: `)).not.toBeInTheDocument();
        });
      } else {
        it('should render summary', () => {
          renderWithWrapper(<Execute tasks={tasks} />);

          expect(screen.queryByText('Aborted!!')).not.toBeInTheDocument();
          expect(screen.getByText(`Accepted: ${summary.accepted}`)).toBeInTheDocument();
          expect(screen.getByText(`Rejected: ${summary.rejected}`)).toBeInTheDocument();
          expect(screen.getByText(`Failed: ${summary.failed}`)).toBeInTheDocument();
          expect(screen.getByText(`Undecided: ${summary.undecided}`)).toBeInTheDocument();
        });
      }
    });
  });
});
