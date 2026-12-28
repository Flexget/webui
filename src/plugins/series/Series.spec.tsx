import { FC, useEffect } from 'react';
import { cleanup, fireEvent, screen } from '@testing-library/react';
import { Navigate, useNavigate, Routes, Route } from 'react-router-dom';
import fetchMock from 'fetch-mock';
import { renderWithWrapper } from 'utils/tests';
import AppBar from 'core/layout/AppBar';
import Series from './Series';

interface Props {
  path: string;
}

const TestSeries: FC<Props> = ({ path }) => {
  const navigate = useNavigate();
  useEffect(() => {
    navigate(path);
  }, [path, navigate]);
  return (
    <>
      <AppBar toggleSidebar={jest.fn()} />
      <Routes>
        <Route path="/series/*" element={<Series />} />
      </Routes>
    </>
  );
};

describe('plugins/series', () => {
  beforeEach(() => {
    fetchMock
      .get('/api/series_list', [{ id: 1, name: 'List 1', added_on: '' }])
      .get('glob:/api/series/1', {})
      .get('glob:/api/series?*', [])
      .get('glob:/api/series/1/episodes?*', [])
      .get('glob:/api/series/1/episodes/2/releases?*', [])
      .catch();
  });

  afterEach(() => {
    cleanup();
    fetchMock.reset();
  });

  describe('contextual app bar', () => {
    describe.each`
      name          | title         | path
      ${'series'}   | ${'Series'}   | ${'/series'}
      ${'episodes'} | ${'Episodes'} | ${'/series/1'}
    `('$name', ({ title, path }) => {
      it(`should have title ${title} on ${path}`, async () => {
        const { findByText } = renderWithWrapper(<TestSeries path={path} />);

        expect(await findByText(title, { selector: 'h6' })).toBeInTheDocument();
      });
    });
  });

  it('should keep the selected list when returning from the episodes', async () => {
    const show = { id: 1, name: 'Lost', alternate_names: [], in_tasks: [], lists: [] };
    fetchMock.get('glob:/api/series?*', [{ ...show, identifiers: {} }], { overwriteRoutes: true });
    fetchMock.get(/api\/(tvdb|trakt|tvmaze)/, 404);
    renderWithWrapper(
      <>
        <AppBar toggleSidebar={jest.fn()} />
        <Routes>
          <Route path="/series/*" element={<Series />} />
          <Route path="*" element={<Navigate to="/series" />} />
        </Routes>
      </>,
    );
    fireEvent.click(await screen.findByRole('tab', { name: 'List 1' }));
    fireEvent.click(await screen.findByRole('heading', { name: 'Lost' }));
    fireEvent.click(await screen.findByLabelText('go back'));

    expect(await screen.findByRole('tab', { name: 'List 1' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
  });
});
