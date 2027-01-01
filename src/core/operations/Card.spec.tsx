import fetchMock from 'fetch-mock';
import { fireEvent, screen } from '@testing-library/react';
import { renderWithWrapper } from 'utils/tests';
import Card from './Card';

describe('core/operations/Card', () => {
  beforeEach(() => {
    fetchMock.post('/api/server/manage', 200).get('/api/database/plugins', []).catch();
  });

  afterEach(() => {
    fetchMock.reset();
  });

  it('should call reload when the button is clicked', () => {
    renderWithWrapper(<Card />);

    const button = screen.getByText('Reload');

    fireEvent.click(button);

    expect(
      fetchMock.called('/api/server/manage', {
        body: {
          operation: 'reload',
        },
      }),
    ).toBeTrue();
  });

  it('should open shutdown dialog', () => {
    renderWithWrapper(<Card />);

    const button = screen.getByText('Shutdown');

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    fireEvent.click(button);

    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('should open database drawer', () => {
    renderWithWrapper(<Card />);

    const button = screen.getByText('Database');

    expect(screen.queryByText('DB Operations')).not.toBeInTheDocument();

    fireEvent.click(button);

    expect(screen.getByText('DB Operations')).toBeInTheDocument();
  });
});
