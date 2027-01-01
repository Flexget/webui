import { render, screen } from '@testing-library/react';
import { makeRawEntry } from '../fixtures';
import { toDefaultEntry } from '../utils';
import Card from './index';

describe('core/entry/cards/Default', () => {
  const entry = toDefaultEntry(makeRawEntry());
  it('contains title', () => {
    render(<Card entry={entry} />);

    expect(screen.getByText(entry.title)).toBeInTheDocument();
  });

  it('contains originalUrl', () => {
    render(<Card entry={entry} />);

    expect(screen.getByText(entry.originalUrl)).toBeInTheDocument();
  });

  it('works with className', () => {
    render(<Card entry={entry} className="testClassName" />);
    expect(screen.getByText(entry.title, { selector: '.testClassName *' })).toBeInTheDocument();
  });
});
