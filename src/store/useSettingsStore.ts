import { create } from 'zustand';
import {
  DEFAULT_SETTINGS,
  type GlobalSettings,
  type ThemePreference,
} from '../types';
import { clampFps } from '../lib/timing';
import { applyTheme, resolveTheme, systemPrefersDark } from '../lib/theme';
import { getRepository } from './repository';

interface SettingsState {
  settings: GlobalSettings;
  loaded: boolean;
  /** Load persisted settings and apply the theme. */
  load: () => Promise<void>;
  setDefaultFps: (fps: number) => void;
  setDefaultGrid: (enabled: boolean) => void;
  setTheme: (theme: ThemePreference) => void;
  setOnboardingComplete: (complete: boolean) => void;
  setLastOpenedProject: (id: string | undefined) => void;
  /** Re-apply the active theme (e.g. on OS scheme change). */
  refreshTheme: () => void;
}

function persist(settings: GlobalSettings): void {
  void getRepository().saveSettings(settings);
}

export const useSettingsStore = create<SettingsState>((set, get) => {
  const update = (patch: Partial<GlobalSettings>) => {
    const settings = { ...get().settings, ...patch };
    set({ settings });
    persist(settings);
    applyTheme(resolveTheme(settings.theme, systemPrefersDark()));
  };

  return {
    settings: { ...DEFAULT_SETTINGS },
    loaded: false,

    async load() {
      const settings = await getRepository().getSettings();
      set({ settings, loaded: true });
      applyTheme(resolveTheme(settings.theme, systemPrefersDark()));
    },

    setDefaultFps: (fps) => update({ defaultFps: clampFps(fps) }),
    setDefaultGrid: (enabled) => update({ defaultGridEnabled: enabled }),
    setTheme: (theme) => update({ theme }),
    setOnboardingComplete: (complete) =>
      update({ onboardingComplete: complete }),
    setLastOpenedProject: (id) => update({ lastOpenedProjectId: id }),

    refreshTheme() {
      const { theme } = get().settings;
      applyTheme(resolveTheme(theme, systemPrefersDark()));
    },
  };
});
