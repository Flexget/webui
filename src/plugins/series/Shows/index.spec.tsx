import { FC } from 'react';
import { fireEvent, getNodeText, waitFor, screen } from '@testing-library/react';
import fetchMock from 'fetch-mock';
import { renderWithWrapper } from 'utils/tests';
import AppBar from 'core/layout/AppBar';
import Shows from './index';

const TestShows: FC = () => {
  return (
    <>
      <AppBar toggleSidebar={jest.fn()} />
      <Shows />
    </>
  );
};

describe('plugins/series/shows', () => {
  beforeEach(() => {
    fetchMock.get('glob:/api/series?*', []).catch();
  });

  afterEach(() => {
    fetchMock.reset();
  });

  describe('Header', () => {
    it('should change order when changing the value', async () => {
      renderWithWrapper(<TestShows />);
      const dropdown = screen.getByLabelText('Order');

      fireEvent.mouseDown(dropdown);
      const options = await screen.findAllByRole('option');

      expect(options).toHaveLength(2);
      expect(dropdown).toHaveTextContent(getNodeText(options[0]));
      fireEvent.click(options[1]);
      expect(dropdown).toHaveTextContent(getNodeText(options[1]));
      await waitFor(() =>
        expect(
          fetchMock.called(`glob:/api/series?*order=${options[1].getAttribute('data-value')}*`),
        ).toBeTrue(),
      );
    });

    it('should change config when changing the value', async () => {
      renderWithWrapper(<TestShows />);
      const dropdown = screen.getByLabelText('Configured');

      fireEvent.mouseDown(dropdown);
      const options = await screen.findAllByRole('option');

      expect(options).toHaveLength(3);
      expect(dropdown).toHaveTextContent(getNodeText(options[0]));
      fireEvent.click(options[1]);
      expect(dropdown).toHaveTextContent(getNodeText(options[1]));
      await waitFor(() =>
        expect(
          fetchMock.called(`glob:/api/series?*in_config=${options[1].getAttribute('data-value')}*`),
        ).toBeTrue(),
      );
    });

    it('should change sortBy when changing the value', async () => {
      renderWithWrapper(<TestShows />);
      const dropdown = screen.getByLabelText('Sort By');

      fireEvent.mouseDown(dropdown);
      const options = await screen.findAllByRole('option');

      expect(options).toHaveLength(2);
      expect(dropdown).toHaveTextContent(getNodeText(options[0]));
      fireEvent.click(options[1]);
      expect(dropdown).toHaveTextContent(getNodeText(options[1]));
      await waitFor(() =>
        expect(
          fetchMock.called(`glob:/api/series?*sort_by=${options[1].getAttribute('data-value')}*`),
        ).toBeTrue(),
      );
    });
  });
});
