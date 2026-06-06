import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Home } from './Home';
import { NewProjectDialog } from './NewProjectDialog';
import { renderWithRouter, resetStores } from '../test/render';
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

describe('Home empty state', () => {
  it('prompts to create a first project', () => {
    renderWithRouter(<Home />);
    expect(screen.getByText('No projects yet')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /create project/i }),
    ).toBeInTheDocument();
  });

  it('opens the new-project dialog from the empty state', async () => {
    renderWithRouter(<Home />);
    await userEvent.click(
      screen.getByRole('button', { name: /create project/i }),
    );
    expect(screen.getByRole('dialog', { name: 'New project' })).toBeVisible();
  });

  it('navigates to settings', async () => {
    renderWithRouter(<Home />);
    await userEvent.click(screen.getByRole('button', { name: 'Settings' }));
    expect(navigate).toHaveBeenCalledWith('/settings');
  });
});

describe('Home populated', () => {
  beforeEach(async () => {
    await useProjectsStore
      .getState()
      .create({ name: 'Robot Adventure', aspectRatio: '9:16', fps: 12 });
  });

  it('lists projects and opens one on tap', async () => {
    renderWithRouter(<Home />);
    expect(screen.getByText('Robot Adventure')).toBeInTheDocument();
    await userEvent.click(
      screen.getByRole('button', { name: /open robot adventure/i }),
    );
    expect(navigate).toHaveBeenCalledWith(expect.stringMatching(/^\/studio\//));
  });

  it('renames a project via the overflow menu', async () => {
    renderWithRouter(<Home />);
    await userEvent.click(
      screen.getByRole('button', { name: 'Project options' }),
    );
    await userEvent.click(screen.getByRole('menuitem', { name: 'Rename' }));
    const input = screen.getByLabelText('Project name');
    await userEvent.clear(input);
    await userEvent.type(input, 'Renamed{Enter}');
    await waitFor(() =>
      expect(useProjectsStore.getState().projects[0].name).toBe('Renamed'),
    );
  });

  it('deletes a project after inline confirmation', async () => {
    renderWithRouter(<Home />);
    await userEvent.click(
      screen.getByRole('button', { name: 'Project options' }),
    );
    await userEvent.click(screen.getByRole('menuitem', { name: 'Delete' }));
    await userEvent.click(
      screen.getByRole('menuitem', { name: /confirm delete/i }),
    );
    await waitFor(() =>
      expect(useProjectsStore.getState().projects).toHaveLength(0),
    );
  });

  it('duplicates a project', async () => {
    renderWithRouter(<Home />);
    await userEvent.click(
      screen.getByRole('button', { name: 'Project options' }),
    );
    await userEvent.click(screen.getByRole('menuitem', { name: 'Duplicate' }));
    await waitFor(() =>
      expect(useProjectsStore.getState().projects).toHaveLength(2),
    );
  });
});

describe('NewProjectDialog', () => {
  it('validates an empty name and creates on submit', async () => {
    const onCreate = vi.fn();
    renderWithRouter(
      <NewProjectDialog open onClose={() => {}} onCreate={onCreate} />,
    );
    // Create is disabled with an empty name.
    expect(screen.getByRole('button', { name: 'Create' })).toBeDisabled();
    await userEvent.type(screen.getByLabelText('Name'), 'My Movie');
    // Pick the 1:1 aspect ratio.
    await userEvent.click(screen.getByRole('radio', { name: '1:1' }));
    await userEvent.click(screen.getByRole('button', { name: 'Create' }));
    expect(onCreate).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'My Movie', aspectRatio: '1:1' }),
    );
  });

  it('shows the live fps readout', async () => {
    renderWithRouter(
      <NewProjectDialog open onClose={() => {}} onCreate={() => {}} />,
    );
    const slider = screen.getByLabelText('Starting frames per second');
    const { fireEvent } = await import('@testing-library/react');
    fireEvent.change(slider, { target: { value: '24' } });
    expect(screen.getByText(/24 fps/)).toBeInTheDocument();
  });
});

describe('Home create flow', () => {
  it('creates a project and navigates into the studio', async () => {
    renderWithRouter(<Home />);
    await userEvent.click(
      screen.getByRole('button', { name: /create project/i }),
    );
    const dialog = screen.getByRole('dialog', { name: 'New project' });
    await userEvent.type(within(dialog).getByLabelText('Name'), 'Fresh');
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Create' }),
    );
    await waitFor(() =>
      expect(navigate).toHaveBeenCalledWith(
        expect.stringMatching(/^\/studio\//),
      ),
    );
  });
});
