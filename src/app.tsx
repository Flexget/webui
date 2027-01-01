import { createRoot } from 'react-dom/client';
import Root from 'Root';
import '@fontsource/roboto/latin.css';
import '@fontsource/roboto/latin-italic.css';
import 'normalize.css';

createRoot(document.getElementById('react')!).render(<Root />);
