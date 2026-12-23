import { FC } from 'react';
import ManagedList from '../base';
import { SeriesListContainer } from './hooks';

const SeriesList: FC = () => {
  return (
    <SeriesListContainer.Provider>
      <ManagedList title="Series List" />
    </SeriesListContainer.Provider>
  );
};

export default SeriesList;
