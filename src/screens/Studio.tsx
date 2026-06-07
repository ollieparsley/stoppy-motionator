import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { IconButton } from '../components/ui/IconButton';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import { useStudioStore } from '../store/useStudioStore';
import { useProjectsStore } from '../store/useProjectsStore';
import { CaptureView } from './studio/CaptureView';
import { PlaybackView } from './studio/PlaybackView';
import { AudioMixer } from './AudioMixer';
import { ExportSheet } from './ExportSheet';

type StudioMode = 'capture' | 'playback';

/** Studio hub: capture/playback peer modes plus audio and export sheets. */
export function Studio() {
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();
  const { project, mode, setMode, open, close } = useStudioStore();
  const [audioOpen, setAudioOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    let active = true;
    if (projectId) {
      void open(projectId).then(() => {
        if (active && !useStudioStore.getState().project) setNotFound(true);
      });
      // Note: we no longer prime the mic here. iOS Safari rejects a
      // getUserMedia call that isn't tied to a user gesture, so a mount-time
      // prime never prompts there — and a second getUserMedia can interrupt
      // the live camera track. The mic now prompts lazily on the first Record
      // tap (a gesture) instead (PRD §4.7).
    }
    return () => {
      active = false;
      close();
      void useProjectsStore.getState().refreshStorage();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId]);

  if (notFound) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4 p-8 text-center">
        <p className="text-on-surface-muted">
          This project could not be found.
        </p>
        <button
          onClick={() => navigate('/')}
          className="rounded-full bg-brand-500 px-5 py-2.5 font-semibold text-white"
        >
          Back to projects
        </button>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="flex h-full items-center justify-center bg-surface">
        <span className="text-on-surface-muted">Loading…</span>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col bg-surface">
      <header className="flex h-14 items-center gap-2 px-3">
        <IconButton
          icon="arrow_back"
          label="Back to projects"
          onClick={() => navigate('/')}
        />
        <h1 className="min-w-0 flex-1 truncate font-display text-base font-bold">
          {project.name}
        </h1>
        <SegmentedControl<StudioMode>
          ariaLabel="Studio mode"
          value={mode}
          onChange={setMode}
          segments={[
            { value: 'capture', label: 'Capture' },
            { value: 'playback', label: 'Play' },
          ]}
        />
        <IconButton
          icon="volume_up"
          label="Audio mixer"
          onClick={() => setAudioOpen(true)}
        />
        <IconButton
          icon="ios_share"
          label="Export"
          onClick={() => setExportOpen(true)}
        />
      </header>

      {mode === 'capture' ? (
        <CaptureView />
      ) : (
        <PlaybackView onCapture={() => setMode('capture')} />
      )}

      <AudioMixer open={audioOpen} onClose={() => setAudioOpen(false)} />
      <ExportSheet open={exportOpen} onClose={() => setExportOpen(false)} />
    </div>
  );
}
