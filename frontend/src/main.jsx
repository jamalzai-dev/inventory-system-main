import { createRoot } from 'react-dom/client';
import '../../app/preferences.js';
import { createWorkspace } from './workspace.js';
import App from './App.jsx';
import './styles.css';

import { setLanguage } from '../../app/i18n.js';
setLanguage(document.documentElement.lang);
createRoot(document.getElementById('app')).render(<App store={createWorkspace()} />);
