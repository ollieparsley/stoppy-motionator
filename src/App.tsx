import { useEffect, useState } from 'react';
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
} from 'react-router-dom';
import { Splash } from './screens/Splash';
import { Onboarding } from './screens/Onboarding';
import { Home } from './screens/Home';
import { Settings } from './screens/Settings';
import { Studio } from './screens/Studio';
import { useSettingsStore } from './store/useSettingsStore';
import { useProjectsStore } from './store/useProjectsStore';

/** Redirects first-run users to onboarding before they reach Home. */
function RequireOnboarding({ children }: { children: React.ReactNode }) {
  const complete = useSettingsStore((s) => s.settings.onboardingComplete);
  const location = useLocation();
  if (!complete) {
    return <Navigate to="/onboarding" state={{ from: location }} replace />;
  }
  return <>{children}</>;
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/onboarding" element={<Onboarding />} />
      <Route
        path="/"
        element={
          <RequireOnboarding>
            <Home />
          </RequireOnboarding>
        }
      />
      <Route path="/settings" element={<Settings />} />
      <Route path="/studio/:projectId" element={<Studio />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

/** Root component: boots persistence + settings, then renders the router. */
export function App() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      await useSettingsStore.getState().load();
      await useProjectsStore.getState().load();
      // Keep the system theme in sync if the OS scheme changes.
      const mq = globalThis.matchMedia?.('(prefers-color-scheme: dark)');
      mq?.addEventListener?.('change', () =>
        useSettingsStore.getState().refreshTheme(),
      );
      if (active) setReady(true);
    })();
    return () => {
      active = false;
    };
  }, []);

  if (!ready) return <Splash />;

  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <div className="mx-auto h-full max-w-md overflow-hidden bg-surface shadow-xl">
        <AppRoutes />
      </div>
    </BrowserRouter>
  );
}
