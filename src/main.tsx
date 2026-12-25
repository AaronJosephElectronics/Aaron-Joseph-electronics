import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import { ExperienceModeProvider } from './context/ExperienceModeContext';
import { LanguageProvider } from './context/LanguageContext';
import { SerialHubProvider } from './context/SerialHubContext';
import './index.css';

registerSW({ immediate: true });

createRoot(document.getElementById('root')!).render(
  <LanguageProvider>
    <ExperienceModeProvider>
      <SerialHubProvider>
        <App />
      </SerialHubProvider>
    </ExperienceModeProvider>
  </LanguageProvider>
);
