import { FC } from 'react';
import { screen } from '@testing-library/react';
import AppBar from 'core/layout/AppBar';
import { renderWithWrapper } from 'utils/tests';
import { Home, Tv, Movie } from '@mui/icons-material';
import { registerPlugin } from 'core/plugins/registry';
import HomePage from './index';

const TestHome: FC = () => {
  return (
    <>
      <AppBar toggleSidebar={jest.fn()} />
      <HomePage />
    </>
  );
};

registerPlugin('/tasks', {
  displayName: 'Tasks',
  icon: Home,
  component: () => <div />,
  cardComponent: () => <div />,
});

registerPlugin('series', {
  displayName: 'Series',
  icon: Tv,
  cardComponent: () => <div />,
});

registerPlugin('/movies', {
  displayName: 'Movies',
  icon: Movie,
  component: () => <div />,
});

describe('core/home', () => {
  it('should have title Managed List', () => {
    renderWithWrapper(<TestHome />);

    expect(screen.getByText('Flexget Manager', { selector: 'h6' })).toBeInTheDocument();
  });

  it('should render plugin cards', () => {
    renderWithWrapper(<TestHome />);

    expect(screen.getByText('Tasks')).toBeInTheDocument();
    expect(screen.getByText('Series')).toBeInTheDocument();
    expect(screen.queryByText('Movies')).not.toBeInTheDocument();
  });

  it('should have plugin links', () => {
    renderWithWrapper(<TestHome />);

    expect(screen.getByRole('link', { name: 'See More' })).toHaveAttribute('href', '/tasks');
  });
});
