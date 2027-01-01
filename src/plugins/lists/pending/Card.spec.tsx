import React, { FC, useEffect } from 'react';
import { useContainer } from 'unstated-next';
import { render, fireEvent, screen } from '@testing-library/react';
import { BaseProviders } from 'utils/tests';
import { makeRawEntry } from 'core/entry/fixtures';
import fetchMock from 'fetch-mock';
import EntryCard from '../base/EntryList/EntryCard';
import { ListContainer, actions } from '../base/hooks/list';
import { EntryContainer } from '../base/hooks/entry';
import { PendingListEntry } from './types';
import { PendingListContainer } from './hooks';

const TestEntryCard: typeof EntryCard = props => {
  const [, dispatch] = useContainer(ListContainer);

  useEffect(() => {
    dispatch(actions.selectList(1));
  }, [dispatch]);

  return <EntryCard {...props} />;
};

const wrapper: FC<{ children?: React.ReactNode }> = ({ children }) => (
  <BaseProviders>
    <PendingListContainer.Provider>
      <ListContainer.Provider>
        <EntryContainer.Provider>{children}</EntryContainer.Provider>
      </ListContainer.Provider>
    </PendingListContainer.Provider>
  </BaseProviders>
);

describe('plugins/pendingList/EntryList/EntryCard', () => {
  beforeEach(() => {
    fetchMock
      .put('glob:/api/pending_list/1/entries/*', {})
      .delete('glob:/api/pending_list/1/entries/*', {})
      .get('/api/tasks', 200)
      .catch();
  });

  afterEach(() => {
    fetchMock.reset();
  });
  const entry = makeRawEntry();

  describe('approved entry', () => {
    const approvedEntry: PendingListEntry = {
      ...entry,
      id: 1,
      entry,
      listId: 1,
      addedOn: new Date().toISOString(),
      approved: true,
    };
    const handleInjectClick = jest.fn();
    const handleRemoveClick = jest.fn();
    const component = (
      <TestEntryCard
        entry={approvedEntry}
        onInjectClick={handleInjectClick}
        onRemoveClick={handleRemoveClick}
      />
    );

    it('should render approvedEntry properly', () => {
      render(component, { wrapper });

      expect(screen.getByText('Approved')).toBeInTheDocument();
    });

    it('should call endpoint when pressing reject', () => {
      render(component, { wrapper });
      fireEvent.click(screen.getByLabelText('reject'));
      expect(fetchMock.called('/api/pending_list/1/entries/1')).toBeTrue();
    });
  });

  describe('rejected entry', () => {
    const rejectedEntry: PendingListEntry = {
      ...entry,
      id: 2,
      entry,
      listId: 1,
      addedOn: new Date().toISOString(),
      approved: false,
    };
    const handleInjectClick = jest.fn();
    const handleRemoveClick = jest.fn();
    const component = (
      <TestEntryCard
        entry={rejectedEntry}
        onInjectClick={handleInjectClick}
        onRemoveClick={handleRemoveClick}
      />
    );

    it('should render approvedEntry properly', () => {
      render(component, { wrapper });

      expect(screen.queryByText('Approved')).not.toBeInTheDocument();
    });

    it('should call endpoint when pressing approve', () => {
      render(component, { wrapper });
      fireEvent.click(screen.getByLabelText('approve'));

      expect(fetchMock.called('/api/pending_list/1/entries/2')).toBeTrue();
    });
  });
});
