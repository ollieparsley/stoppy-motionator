import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import { App } from './App';
import { initRepository } from './store/repository';
import './index.css';

// Initialise the persistence layer before mounting so the first paint reads
// real data. Then register the service worker for offline/installable PWA.
async function bootstrap() {
  await initRepository();
  const root = createRoot(document.getElementById('root')!);
  root.render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
  registerSW({ immediate: true });
}

void bootstrap();
