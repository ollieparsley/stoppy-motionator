import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Splash } from './Splash';
import { Onboarding } from './Onboarding';
import { StorageWarning } from './StorageWarning';
import { renderWithRouter, resetStores } from '../test/render';
import { useSettingsStore } from '../store/useSettingsStore';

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

describe('Splash', () => {
  it('renders the brand and loading status', () => {
    renderWithRouter(<Splash />);
    expect(screen.getByText('Stoppy Motionator')).toBeInTheDocument();
    expect(screen.getByRole('status')).toBeInTheDocument();
  });
});

describe('Onboarding', () => {
  it('walks through the three steps and finishes', async () => {
    renderWithRouter(<Onboarding />);
    expect(screen.getByText('Set the stage')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByText('Tap to capture')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByText('Bring it to life')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Get Started' }));
    expect(useSettingsStore.getState().settings.onboardingComplete).toBe(true);
    expect(navigate).toHaveBeenCalledWith('/', { replace: true });
  });

  it('can go back a step', async () => {
    renderWithRouter(<Onboarding />);
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    await userEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(screen.getByText('Set the stage')).toBeInTheDocument();
  });

  it('skips straight to home', async () => {
    renderWithRouter(<Onboarding />);
    await userEvent.click(screen.getByRole('button', { name: 'Skip' }));
    expect(useSettingsStore.getState().settings.onboardingComplete).toBe(true);
    expect(navigate).toHaveBeenCalledWith('/', { replace: true });
  });
});

describe('StorageWarning', () => {
  it('shows remaining space and triggers actions', async () => {
    const onManage = vi.fn();
    const onDismiss = vi.fn();
    renderWithRouter(
      <StorageWarning
        open
        estimate={{ usedBytes: 90, quotaBytes: 100 }}
        onManage={onManage}
        onDismiss={onDismiss}
      />,
    );
    expect(screen.getByText('Running low on space')).toBeInTheDocument();
    expect(screen.getByText('90%')).toBeInTheDocument();
    await userEvent.click(
      screen.getByRole('button', { name: 'Manage storage' }),
    );
    expect(onManage).toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
    expect(onDismiss).toHaveBeenCalled();
  });

  it('renders nothing when closed', () => {
    const { container } = renderWithRouter(
      <StorageWarning
        open={false}
        estimate={{ usedBytes: 0, quotaBytes: 0 }}
        onManage={() => {}}
        onDismiss={() => {}}
      />,
    );
    expect(container).toBeEmptyDOMElement();
  });
});
