import { within, screen } from '@testing-library/react';
import { renderWithWrapper } from 'utils/tests';
import { makeLogMessage } from './fixtures';
import { LogLevel } from './types';
import LogTable from './LogTable';

jest.mock('oboe');

describe('plugins/log/LogTable', () => {
  const messages = [
    makeLogMessage(),
    makeLogMessage(LogLevel.Error),
    makeLogMessage(LogLevel.Info),
    makeLogMessage(LogLevel.Critical),
  ];
  it('should have headers', () => {
    renderWithWrapper(<LogTable messages={messages} />);
    const headers = screen.getAllByRole('columnheader');

    expect(headers).toHaveLength(5);
  });

  it('should have rows', async () => {
    renderWithWrapper(<LogTable messages={messages} />);
    const rows = await within(screen.getByLabelText('grid')).findAllByRole('row');

    // react-virtualized also marks its inner scroll container as role="row"
    expect(rows.filter(r => r.hasAttribute('aria-rowindex'))).toHaveLength(4);
  });
});
