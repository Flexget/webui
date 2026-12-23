import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { Link } from 'common/styles';
import LinkDropdown from './LinkDropdown';

describe('core/entry/cards/LinkDropdown', () => {
  it('should not follow the link of the card it is in', async () => {
    render(
      <MemoryRouter>
        <Routes>
          <Route
            path="/"
            element={
              <Link to="/other">
                <LinkDropdown options={[{ label: 'TVDB', url: 'http://tvdb' }]} />
              </Link>
            }
          />
          <Route path="/other" element="Other page" />
        </Routes>
      </MemoryRouter>,
    );

    // False when the default is prevented, otherwise the browser loads the page of the link
    expect(fireEvent.click(screen.getByRole('button'))).toBeFalse();
    const item = await screen.findByRole('menuitem', { name: 'TVDB' });
    expect(fireEvent.click(item)).toBeTrue();

    // eslint-disable-next-line testing-library/no-node-access
    fireEvent.click(document.querySelector('.MuiBackdrop-root')!);
    await waitFor(() => expect(screen.queryByRole('menuitem')).not.toBeInTheDocument());
    expect(screen.queryByText('Other page')).not.toBeInTheDocument();
  });
});
