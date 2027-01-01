import { FC } from 'react';
import fetchMock from 'fetch-mock';
import { fireEvent, screen } from '@testing-library/react';
import { renderWithWrapper } from 'utils/tests';
import InfoStatus from 'core/status/InfoStatus';
import { DatabaseOperation } from './types';
import Operations from './Operations';

interface Props {
  open?: boolean;
}

const TestOperations: FC<Props> = ({ open = false }) => {
  return (
    <>
      <InfoStatus />
      <Operations open={open} onClose={jest.fn()} />
    </>
  );
};

const buttonsDisabled = () => {
  expect(screen.getByRole('button', { name: 'Cleanup' })).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Vacuum' })).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Reset Plugin' })).toBeDisabled();
};

describe('core/layout/SideNav/Operations', () => {
  beforeEach(() => {
    fetchMock
      .get('/api/database/plugins', ['plugin', 'another_plugin'])
      .post('/api/database', { message: 'success' })
      .catch();
  });

  afterEach(() => {
    fetchMock.reset();
  });

  it('should render operations drawer if open', () => {
    renderWithWrapper(<TestOperations open />);

    expect(screen.getByRole('presentation')).toBeInTheDocument();
  });

  it('should not render operations drawer if closed', () => {
    renderWithWrapper(<TestOperations />);

    expect(screen.queryByRole('presentation')).not.toBeInTheDocument();
  });

  describe('cleanup', () => {
    it('should make request when clicked', () => {
      renderWithWrapper(<TestOperations open />);
      const button = screen.getByRole('button', { name: 'Cleanup' });

      fireEvent.click(button);

      expect(
        fetchMock.called('/api/database', {
          body: { operation: DatabaseOperation.Cleanup },
        }),
      ).toBeTrue();
      buttonsDisabled();
    });
  });

  describe('vacuum', () => {
    it('should make request when clicked', () => {
      renderWithWrapper(<TestOperations open />);
      const button = screen.getByRole('button', { name: 'Vacuum' });

      fireEvent.click(button);
      expect(
        fetchMock.called('/api/database', {
          body: { operation: DatabaseOperation.Vacuum },
        }),
      ).toBeTrue();
      buttonsDisabled();
    });
  });

  describe('plugin reset', () => {
    it('should make request when clicked', async () => {
      renderWithWrapper(<TestOperations open />);
      const button = screen.getByRole('button', { name: 'Reset Plugin' });

      const dropdown = screen.getByLabelText('Plugin name');

      fireEvent.mouseDown(dropdown);

      const options = await screen.findAllByRole('option');

      expect(options).toHaveLength(2);
      fireEvent.click(options[1]);

      fireEvent.click(button);

      expect(
        fetchMock.called('/api/database', {
          body: { operation: DatabaseOperation.PluginReset, plugin_name: 'another_plugin' },
        }),
      ).toBeTrue();
      buttonsDisabled();
    });
  });
});
