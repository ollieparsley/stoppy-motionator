import { type ReactElement } from 'react';
import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { setRepository } from '../store/repository';
import { createMemoryRepository } from '../lib/storage/repository';
import { useSettingsStore } from '../store/useSettingsStore';
import { useProjectsStore } from '../store/useProjectsStore';
import { useStudioStore } from '../store/useStudioStore';
import { DEFAULT_SETTINGS } from '../types';

/** Reset all stores and install a fresh in-memory repository for a test. */
export function resetStores() {
  setRepository(createMemoryRepository());
  useSettingsStore.setState({
    settings: { ...DEFAULT_SETTINGS, onboardingComplete: true },
    loaded: true,
  });
  useProjectsStore.setState({
    projects: [],
    loaded: true,
    storage: { usedBytes: 0, quotaBytes: 0 },
  });
  useStudioStore.getState().close();
}

/** Render a component inside a MemoryRouter at the given route. */
export function renderWithRouter(
  ui: ReactElement,
  { route = '/' }: { route?: string } = {},
) {
  return render(<MemoryRouter initialEntries={[route]}>{ui}</MemoryRouter>);
}
