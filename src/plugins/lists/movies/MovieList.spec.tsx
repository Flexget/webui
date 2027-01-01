import { FC } from 'react';
import { screen } from '@testing-library/react';
import fetchMock from 'fetch-mock';
import { renderWithWrapper } from 'utils/tests';
import AppBar from 'core/layout/AppBar';
import { TaskContainer } from 'plugins/tasks/hooks';
import EntryList from './MovieList';

const TestEntryList: FC = () => {
  return (
    <TaskContainer.Provider>
      <AppBar toggleSidebar={jest.fn()} />
      <EntryList />
    </TaskContainer.Provider>
  );
};

describe('plugins/lists/movies', () => {
  beforeEach(() => {
    fetchMock
      .get('/api/movie_list', [])
      .get('glob:/api/movie_list/*/movies?*', [])
      .get('/api/tasks', [])
      .catch();
  });

  afterEach(() => {
    fetchMock.reset();
  });

  describe('contextual app bar', () => {
    it('should have title Managed List', () => {
      renderWithWrapper(<TestEntryList />);

      expect(screen.getByText('Movie List', { selector: 'h6' })).toBeInTheDocument();
    });
  });
});
