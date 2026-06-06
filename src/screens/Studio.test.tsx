import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { Studio } from './Studio';
import { AudioMixer } from './AudioMixer';
import { ExportSheet } from './ExportSheet';
import { resetStores } from '../test/render';
import { getRepository } from '../store/repository';
import { useStudioStore } from '../store/useStudioStore';
import { createProject } from '../lib/project-factory';
import { DEFAULT_SETTINGS, type Project } from '../types';

async function seedProject(): Promise<Project> {
  const project = createProject(
    { name: 'Robot Adventure', aspectRatio: '9:16', fps: 12 },
    DEFAULT_SETTINGS,
  );
  await getRepository().saveProject(project);
  return project;
}

async function seedFrames(projectId: string, n: number) {
  const repo = getRepository();
  for (let i = 0; i < n; i++) {
    await repo.saveFrame(
      {
        id: `${projectId}-f${i}`,
        projectId,
        order: i,
        width: 90,
        height: 160,
        source: 'capture',
        createdAt: i,
        bytes: 100,
      },
      new Blob([new Uint8Array(100)]),
    );
  }
}

function renderStudio(projectId: string) {
  return render(
    <MemoryRouter initialEntries={[`/studio/${projectId}`]}>
      <Routes>
        <Route path="/studio/:projectId" element={<Studio />} />
        <Route path="/" element={<div>Home</div>} />
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(resetStores);

describe('Studio', () => {
  it('shows a not-found message for a missing project', async () => {
    renderStudio('missing');
    expect(await screen.findByText(/could not be found/i)).toBeInTheDocument();
  });

  it('loads a project and shows capture mode by default', async () => {
    const project = await seedProject();
    await seedFrames(project.id, 3);
    renderStudio(project.id);
    expect(await screen.findByText('Robot Adventure')).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Capture' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(screen.getByTestId('frame-counter')).toHaveTextContent(
      /Frame 3 of 3/,
    );
  });

  it('switches to playback mode', async () => {
    const project = await seedProject();
    await seedFrames(project.id, 3);
    renderStudio(project.id);
    await screen.findByText('Robot Adventure');
    await userEvent.click(screen.getByRole('tab', { name: 'Play' }));
    // Opening seeds the current frame to the last captured one.
    expect(screen.getByTestId('playback-counter')).toHaveTextContent(
      /Frame 3 \/ 3/,
    );
  });

  it('opens the audio and export sheets', async () => {
    const project = await seedProject();
    await seedFrames(project.id, 2);
    renderStudio(project.id);
    await screen.findByText('Robot Adventure');
    await userEvent.click(screen.getByRole('button', { name: 'Audio mixer' }));
    expect(screen.getByRole('dialog', { name: 'Audio' })).toBeVisible();
    await userEvent.click(screen.getByRole('button', { name: 'Close' }));
    await userEvent.click(screen.getByRole('button', { name: 'Export' }));
    expect(screen.getByRole('dialog', { name: 'Export' })).toBeVisible();
  });
});

describe('AudioMixer', () => {
  async function openWithProject() {
    const project = await seedProject();
    await useStudioStore.getState().open(project.id);
  }

  it('shows an empty state then adds and edits a track', async () => {
    await openWithProject();
    render(<AudioMixer open onClose={() => {}} />);
    expect(screen.getByText('Add your first track')).toBeInTheDocument();
    await userEvent.click(
      screen.getByRole('button', { name: /record with mic/i }),
    );
    await waitFor(() =>
      expect(useStudioStore.getState().tracks).toHaveLength(1),
    );
    // Mute and solo the new track.
    await userEvent.click(screen.getByRole('button', { name: 'Mute' }));
    expect(useStudioStore.getState().tracks[0].muted).toBe(true);
    await userEvent.click(screen.getByRole('button', { name: 'Solo' }));
    expect(useStudioStore.getState().tracks[0].solo).toBe(true);
  });

  it('adjusts the master volume', async () => {
    await openWithProject();
    render(<AudioMixer open onClose={() => {}} />);
    const { fireEvent } = await import('@testing-library/react');
    fireEvent.change(screen.getByLabelText('Master volume'), {
      target: { value: '50' },
    });
    expect(useStudioStore.getState().masterVolume).toBeCloseTo(0.5);
  });
});

describe('ExportSheet', () => {
  it('switches formats and reports an estimated size', async () => {
    const project = await seedProject();
    await seedFrames(project.id, 5);
    await useStudioStore.getState().open(project.id);
    render(<ExportSheet open onClose={() => {}} />);
    expect(screen.getByText(/Estimated size/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('tab', { name: 'Frame ZIP' }));
    expect(screen.getByText(/numbered JPEG/i)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('tab', { name: 'Project File' }));
    expect(screen.getByText(/full editable project/i)).toBeInTheDocument();
  });

  it('runs a frame-zip export to completion', async () => {
    const project = await seedProject();
    await seedFrames(project.id, 3);
    await useStudioStore.getState().open(project.id);
    render(<ExportSheet open onClose={() => {}} />);
    await userEvent.click(screen.getByRole('tab', { name: 'Frame ZIP' }));
    await userEvent.click(screen.getByRole('button', { name: 'Export' }));
    expect(await screen.findByText('Export complete')).toBeInTheDocument();
  });
});
