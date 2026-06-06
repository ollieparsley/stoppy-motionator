import type { ThemePreference } from '../types';

/** Resolve a theme preference into the concrete mode to apply. */
export function resolveTheme(
  preference: ThemePreference,
  prefersDark: boolean,
): 'light' | 'dark' {
  if (preference === 'system') return prefersDark ? 'dark' : 'light';
  return preference;
}

/** Whether the OS currently prefers a dark colour scheme. */
export function systemPrefersDark(): boolean {
  return (
    globalThis.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false
  );
}

/** Apply the resolved theme to the document root by toggling classes. */
export function applyTheme(mode: 'light' | 'dark'): void {
  const root = globalThis.document?.documentElement;
  if (!root) return;
  root.classList.toggle('dark', mode === 'dark');
  root.classList.toggle('light', mode === 'light');
}
