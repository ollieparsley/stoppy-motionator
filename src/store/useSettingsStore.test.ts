import { beforeEach, describe, expect, it } from 'vitest';
import { useSettingsStore } from './useSettingsStore';
import { setRepository } from './repository';
import { createMemoryRepository } from '../lib/storage/repository';
import { DEFAULT_SETTINGS } from '../types';

describe('useSettingsStore', () => {
  beforeEach(() => {
    setRepository(createMemoryRepository());
    useSettingsStore.setState({
      settings: { ...DEFAULT_SETTINGS },
      loaded: false,
    });
  });

  it('loads defaults from an empty repository', async () => {
    await useSettingsStore.getState().load();
    expect(useSettingsStore.getState().loaded).toBe(true);
    expect(useSettingsStore.getState().settings.defaultFps).toBe(12);
  });

  it('clamps and persists the default fps', async () => {
    useSettingsStore.getState().setDefaultFps(99);
    expect(useSettingsStore.getState().settings.defaultFps).toBe(30);
    // Re-read from the repository to confirm persistence.
    await useSettingsStore.getState().load();
    expect(useSettingsStore.getState().settings.defaultFps).toBe(30);
  });

  it('updates grid, theme and onboarding flags', () => {
    const store = useSettingsStore.getState();
    store.setDefaultGrid(true);
    store.setTheme('dark');
    store.setOnboardingComplete(true);
    store.setLastOpenedProject('abc');
    const s = useSettingsStore.getState().settings;
    expect(s.defaultGridEnabled).toBe(true);
    expect(s.theme).toBe('dark');
    expect(s.onboardingComplete).toBe(true);
    expect(s.lastOpenedProjectId).toBe('abc');
  });

  it('applies the dark class when theme is dark', () => {
    useSettingsStore.getState().setTheme('dark');
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    useSettingsStore.getState().setTheme('light');
    expect(document.documentElement.classList.contains('light')).toBe(true);
  });

  it('refreshTheme reapplies without changing settings', () => {
    useSettingsStore.getState().setTheme('dark');
    useSettingsStore.getState().refreshTheme();
    expect(useSettingsStore.getState().settings.theme).toBe('dark');
  });
});
