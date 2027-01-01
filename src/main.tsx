import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import { installSmartNumberInputs } from './utils/fixNumberInputs';
import App from './App.tsx';
import { ExperienceModeProvider } from './context/ExperienceModeContext';
import { LanguageProvider } from './context/LanguageContext';
import { SerialHubProvider } from './context/SerialHubContext';
import { ToolFinderProvider } from './context/ToolFinderContext';
import './index.css';

installSmartNumberInputs();
registerSW({ immediate: true });

createRoot(document.getElementById('root')!).render(
  <LanguageProvider>
    <ExperienceModeProvider>
      <ToolFinderProvider>
        <SerialHubProvider>
          <App />
        </SerialHubProvider>
      </ToolFinderProvider>
    </ExperienceModeProvider>
  </LanguageProvider>
);
