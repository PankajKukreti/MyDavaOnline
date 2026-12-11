import {createRoot} from 'react-dom/client';
import {Boot} from './pages/Boot';
import {startUiLanguage} from './components/uiLanguage';
import './index.css';

startUiLanguage();
createRoot(document.getElementById('root')!).render(<Boot />);
