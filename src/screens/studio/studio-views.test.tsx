import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CaptureView } from './CaptureView';
import { PlaybackView } from './PlaybackView';
import { resetStores } from '../../test/render';
import { getRepository } from '../../store/repository';
import { useStudioStore } from '../../store/useStudioStore';
import { createProject } from '../../lib/project-factory';
import { DEFAULT_SETTINGS } from '../../types';

async function openProjectWithFrames(n: number) {
  const project = createProject(
    { name: 'Views', aspectRatio: '1:1', fps: 12 },
    DEFAULT_SETTINGS,
  );
  await getRepository().saveProject(project);
  for (let i = 0; i < n; i++) {
    await getRepository().saveFrame(
      {
        id: `${project.id}-f${i}`,
        projectId: project.id,
        order: i,
        width: 50,
        height: 50,
        source: 'capture',
        createdAt: i,
        bytes: 50,
      },
      new Blob([new Uint8Array(50)]),
    );
  }
  await useStudioStore.getState().open(project.id);
  return project;
}

beforeEach(resetStores);

describe('CaptureView', () => {
  it('gates the camera behind a tap, then shows unsupported in jsdom', async () => {
    await openProjectWithFrames(0);
    render(<CaptureView />);
    // The camera no longer auto-starts (iOS Safari needs a user gesture); the
    // idle gate is shown until the user taps it.
    expect(screen.getByTestId('frame-counter')).toHaveTextContent('No frames');
    const start = await screen.findByTestId('start-camera');
    await userEvent.click(start);
    // jsdom has no getUserMedia, so starting resolves to the unsupported state.
    expect(await screen.findByText(/camera unavailable/i)).toBeInTheDocument();
  });

  it('toggles the grid overlay', async () => {
    await openProjectWithFrames(1);
    render(<CaptureView />);
    await userEvent.click(screen.getByRole('button', { name: 'Toggle grid' }));
    expect(useStudioStore.getState().project?.gridEnabled).toBe(true);
    expect(screen.getByTestId('grid-overlay')).toBeInTheDocument();
  });

  it('enables onion skin and adjusts its quick controls', async () => {
    await openProjectWithFrames(1);
    render(<CaptureView />);

    // The controls live in a popover opened from the overlay button.
    await userEvent.click(
      screen.getByRole('button', { name: 'Onion skin settings' }),
    );

    await userEvent.click(screen.getByRole('switch', { name: 'Onion skin' }));
    expect(useStudioStore.getState().project?.onion.enabled).toBe(true);

    await userEvent.click(
      screen.getByRole('button', { name: '3', pressed: false }),
    );
    expect(useStudioStore.getState().project?.onion.prevFrames).toBe(3);

    fireEvent.change(screen.getByLabelText('Onion opacity'), {
      target: { value: '0.6' },
    });
    expect(useStudioStore.getState().project?.onion.opacity).toBeCloseTo(0.6);
  });

  it('imports a photo as a frame', async () => {
    await openProjectWithFrames(0);
    render(<CaptureView />);
    const file = new File([new Uint8Array(10)], 'shot.png', {
      type: 'image/png',
    });
    await userEvent.upload(
      screen.getByLabelText('Choose photos to import'),
      file,
    );
    await waitFor(() =>
      expect(useStudioStore.getState().frames).toHaveLength(1),
    );
  });

  it('retakes the last frame', async () => {
    await openProjectWithFrames(2);
    render(<CaptureView />);
    await userEvent.click(
      screen.getByRole('button', { name: 'Retake last frame' }),
    );
    await waitFor(() =>
      expect(useStudioStore.getState().frames).toHaveLength(1),
    );
  });

  it('enters select mode and bulk-deletes frames', async () => {
    await openProjectWithFrames(3);
    render(<CaptureView />);
    await userEvent.click(screen.getByRole('button', { name: 'Select' }));
    await userEvent.click(screen.getByRole('listitem', { name: /Frame 1/ }));
    await userEvent.click(screen.getByRole('button', { name: /Delete 1/ }));
    await waitFor(() =>
      expect(useStudioStore.getState().frames).toHaveLength(2),
    );
  });
});

describe('PlaybackView', () => {
  it('shows an empty state and a capture shortcut', async () => {
    await openProjectWithFrames(0);
    const onCapture = vi.fn();
    render(<PlaybackView onCapture={onCapture} />);
    await userEvent.click(
      screen.getByRole('button', { name: /switch to capture/i }),
    );
    expect(onCapture).toHaveBeenCalled();
  });

  it('plays, pauses and steps through frames', async () => {
    await openProjectWithFrames(4);
    render(<PlaybackView onCapture={() => {}} />);
    useStudioStore.getState().goFirst();

    await userEvent.click(screen.getByRole('button', { name: 'Play' }));
    expect(useStudioStore.getState().isPlaying).toBe(true);
    await userEvent.click(screen.getByRole('button', { name: 'Pause' }));
    expect(useStudioStore.getState().isPlaying).toBe(false);

    await userEvent.click(screen.getByRole('button', { name: 'Step forward' }));
    expect(useStudioStore.getState().currentIndex).toBe(1);
    await userEvent.click(screen.getByRole('button', { name: 'Step back' }));
    expect(useStudioStore.getState().currentIndex).toBe(0);
    await userEvent.click(screen.getByRole('button', { name: 'Last frame' }));
    expect(useStudioStore.getState().currentIndex).toBe(3);
    await userEvent.click(screen.getByRole('button', { name: 'First frame' }));
    expect(useStudioStore.getState().currentIndex).toBe(0);
  });

  it('scrubs and changes speed', async () => {
    await openProjectWithFrames(5);
    render(<PlaybackView onCapture={() => {}} />);
    const { fireEvent } = await import('@testing-library/react');
    fireEvent.change(screen.getByLabelText('Scrub timeline'), {
      target: { value: '3' },
    });
    expect(useStudioStore.getState().currentIndex).toBe(3);
    fireEvent.change(screen.getByLabelText('Playback speed'), {
      target: { value: '24' },
    });
    expect(useStudioStore.getState().playbackFps).toBe(24);
  });

  it('toggles loop', async () => {
    await openProjectWithFrames(2);
    render(<PlaybackView onCapture={() => {}} />);
    const initial = useStudioStore.getState().loop;
    await userEvent.click(screen.getByRole('button', { name: 'Loop' }));
    expect(useStudioStore.getState().loop).toBe(!initial);
  });
});
