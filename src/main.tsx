import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import { LanguageProvider } from './context/LanguageContext';
import { SerialHubProvider } from './context/SerialHubContext';
import './index.css';

registerSW({ immediate: true });

createRoot(document.getElementById('root')!).render(
  <LanguageProvider>
    <SerialHubProvider>
      <App />
    </SerialHubProvider>
  </LanguageProvider>
);
