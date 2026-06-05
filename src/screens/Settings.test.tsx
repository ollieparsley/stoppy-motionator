import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Settings } from './Settings';
import { renderWithRouter, resetStores } from '../test/render';
import { useSettingsStore } from '../store/useSettingsStore';
import { useProjectsStore } from '../store/useProjectsStore';

const navigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual =
    await vi.importActual<typeof import('react-router-dom')>(
      'react-router-dom',
    );
  return { ...actual, useNavigate: () => navigate };
});

beforeEach(() => {
  resetStores();
  navigate.mockClear();
});

describe('Settings', () => {
  it('steps the default fps within bounds', async () => {
    renderWithRouter(<Settings />);
    await userEvent.click(
      screen.getByRole('button', { name: 'Increase default speed' }),
    );
    expect(useSettingsStore.getState().settings.defaultFps).toBe(13);
    await userEvent.click(
      screen.getByRole('button', { name: 'Decrease default speed' }),
    );
    expect(useSettingsStore.getState().settings.defaultFps).toBe(12);
  });

  it('toggles the grid default', async () => {
    renderWithRouter(<Settings />);
    await userEvent.click(
      screen.getByRole('switch', { name: 'Grid overlay default' }),
    );
    expect(useSettingsStore.getState().settings.defaultGridEnabled).toBe(true);
  });

  it('changes the theme', async () => {
    renderWithRouter(<Settings />);
    await userEvent.click(screen.getByRole('tab', { name: /Dark/ }));
    expect(useSettingsStore.getState().settings.theme).toBe('dark');
  });

  it('navigates home from the back button', async () => {
    renderWithRouter(<Settings />);
    await userEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(navigate).toHaveBeenCalledWith('/');
  });

  it('clears all data after confirmation', async () => {
    await useProjectsStore
      .getState()
      .create({ name: 'Doomed', aspectRatio: '1:1', fps: 12 });
    renderWithRouter(<Settings />);
    await userEvent.click(
      screen.getByRole('button', { name: /clear all data/i }),
    );
    await userEvent.click(screen.getByRole('button', { name: 'Delete all' }));
    await waitFor(() =>
      expect(useProjectsStore.getState().projects).toHaveLength(0),
    );
  });

  it('shows the app version and GitHub link', () => {
    renderWithRouter(<Settings />);
    expect(screen.getByText('v1.0.0')).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /view on github/i }),
    ).toHaveAttribute('href', expect.stringContaining('github.com'));
  });
});
