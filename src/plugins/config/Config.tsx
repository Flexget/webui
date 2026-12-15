import { FC } from 'react';
import { Routes, Route } from 'react-router-dom';
import Sections from './Sections';
import FullConfig from './FullConfig';
import Variables from './Variables';
import Section from './Section';
import SectionEditor from './SectionEditor';

const Config: FC = () => (
  <Routes>
    <Route index element={<Sections />} />
    <Route path="full" element={<FullConfig />} />
    <Route path="variables" element={<Variables />} />
    <Route path=":section" element={<Section />}>
      <Route path=":item" element={<SectionEditor standalone={false} />} />
    </Route>
  </Routes>
);

export default Config;
