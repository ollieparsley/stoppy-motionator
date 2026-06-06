import { beforeEach, describe, expect, it } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import { render } from '@testing-library/react';
import { App } from './App';
import { resetStores } from './test/render';
import { getRepository } from './store/repository';
import { DEFAULT_SETTINGS } from './types';

beforeEach(resetStores);

describe('App', () => {
  it('boots into Home for a returning user', async () => {
    // App reloads settings from the repository on boot, so persist there.
    await getRepository().saveSettings({
      ...DEFAULT_SETTINGS,
      onboardingComplete: true,
    });
    render(<App />);
    await waitFor(() =>
      expect(screen.getByText('No projects yet')).toBeInTheDocument(),
    );
  });

  it('redirects first-run users to onboarding', async () => {
    render(<App />);
    await waitFor(() =>
      expect(screen.getByText('Set the stage')).toBeInTheDocument(),
    );
  });
});
