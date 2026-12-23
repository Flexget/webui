import { FC } from 'react';
import { Routes, Route } from 'react-router-dom';
import { ALL_LISTS, ListContainer } from 'plugins/lists/base/hooks/list';
import Shows from './Shows';
import Episodes from './Episodes';

const Series: FC = () => (
  // Here to keep the selected list while visiting the episodes
  <ListContainer.Provider initialState={ALL_LISTS}>
    <Routes>
      <Route index element={<Shows />} />
      <Route path=":showId/*" element={<Episodes />} />
    </Routes>
  </ListContainer.Provider>
);

export default Series;
