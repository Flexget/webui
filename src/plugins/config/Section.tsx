import { FC } from 'react';
import { useParams } from 'react-router-dom';
import SectionEditor from './SectionEditor';
import SectionItems from './SectionItems';

const itemSections = ['tasks', 'templates'];

// tasks/templates are maps of many named entries, so they get an item
// picker first; every other top-level key goes straight to its own editor.
const Section: FC = () => {
  const { section = '' } = useParams<{ section: string }>();
  return itemSections.includes(section) ? <SectionItems section={section} /> : <SectionEditor />;
};

export default Section;
