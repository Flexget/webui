import { FC } from 'react';
import { screen } from '@testing-library/react';
import { renderWithWrapper } from 'utils/tests';
import AppBar from 'core/layout/AppBar';
import Log from './Log';

jest.mock('oboe');

const TestLog: FC = () => {
  return (
    <>
      <AppBar toggleSidebar={jest.fn()} />
      <Log />
    </>
  );
};

describe('plugins/log', () => {
  describe('contextual app bar', () => {
    it('should have title Log', () => {
      renderWithWrapper(<TestLog />);

      expect(screen.getByText('Log', { selector: 'h6' })).toBeInTheDocument();
    });
  });
});
