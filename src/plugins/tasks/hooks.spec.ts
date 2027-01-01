import { act, renderHook } from '@testing-library/react';
import oboe from 'oboe';
import * as api from 'core/api';
import { useExecuteTaskStream } from './hooks';

jest.unmock('oboe');

const runTask = (events: object[]) => {
  const stream = oboe();
  jest.spyOn(api, 'useFlexgetStream').mockReturnValue([
    { stream, readyState: api.ReadyState.Open },
    { connect: jest.fn(), disconnect: jest.fn() },
  ]);
  const { result } = renderHook(useExecuteTaskStream);
  const tasks = [{ id: 1, name: 'example' }];

  act(() => {
    stream.emit('data', JSON.stringify({ stream: [{ tasks }, ...events] }));
    stream.emit('end');
  });

  return result.current[0].state.tasks[1];
};

describe('useExecuteTaskStream', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('stores the execution summary without overwriting the entry dump', () => {
    const entries = [{ title: 'Example entry' }];
    const summary = { aborted: false, accepted: 1, rejected: 2, failed: 3, undecided: 4 };
    const task = runTask([
      { task_id: 1, entry_dump: entries },
      { task_id: 1, summary },
    ]);

    expect(task.summary).toEqual(summary);
    expect(task.entries).toEqual(entries);
  });

  it('records the abort reason from the summary', () => {
    const task = runTask([
      { task_id: 1, summary: { aborted: true, abort_reason: 'Input failed' } },
    ]);

    expect(task.summary).toEqual({ aborted: true, abortReason: 'Input failed' });
  });
});
