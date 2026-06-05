import { afterEach, describe, expect, it, vi } from 'vitest';
import { applyTheme, resolveTheme, systemPrefersDark } from './theme';

describe('resolveTheme', () => {
  it('honours explicit light/dark', () => {
    expect(resolveTheme('light', true)).toBe('light');
    expect(resolveTheme('dark', false)).toBe('dark');
  });
  it('follows the system preference when set to system', () => {
    expect(resolveTheme('system', true)).toBe('dark');
    expect(resolveTheme('system', false)).toBe('light');
  });
});

describe('systemPrefersDark', () => {
  afterEach(() => vi.unstubAllGlobals());
  it('reads matchMedia', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    expect(systemPrefersDark()).toBe(true);
  });
  it('defaults to false without matchMedia', () => {
    vi.stubGlobal('matchMedia', undefined);
    expect(systemPrefersDark()).toBe(false);
  });
});

describe('applyTheme', () => {
  afterEach(() => {
    document.documentElement.classList.remove('dark', 'light');
  });
  it('toggles the dark class', () => {
    applyTheme('dark');
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(document.documentElement.classList.contains('light')).toBe(false);
    applyTheme('light');
    expect(document.documentElement.classList.contains('light')).toBe(true);
    expect(document.documentElement.classList.contains('dark')).toBe(false);
  });
});
