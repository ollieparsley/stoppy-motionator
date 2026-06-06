import { useRef } from 'react';
import { Sheet } from '../components/ui/Sheet';
import { Icon } from '../components/ui/Icon';
import { Slider } from '../components/ui/Slider';
import { useStudioStore } from '../store/useStudioStore';
import { effectiveGain } from '../lib/audio-mix';
import { useMicrophone } from '../features/audio/useMicrophone';
import type { AudioTrack } from '../types';

interface AudioMixerProps {
  open: boolean;
  onClose: () => void;
}

/** Multi-track audio mixer bottom sheet (PRD §4.7, screen §10). */
export function AudioMixer({ open, onClose }: AudioMixerProps) {
  const {
    tracks,
    masterVolume,
    addTrack,
    removeTrack,
    renameTrack,
    setTrackGain,
    toggleMute,
    toggleSolo,
    setMasterVolume,
  } = useStudioStore();
  const fileInput = useRef<HTMLInputElement>(null);
  const mic = useMicrophone();

  const importAudio = (file: File) => {
    void addTrack(
      {
        name: file.name.replace(/\.[^.]+$/, ''),
        startTime: 0,
        duration: 0,
        gain: 0.8,
        muted: false,
        solo: false,
        source: 'import',
      },
      file,
    );
  };

  // Toggle mic recording: first tap opens the mic and records (prompting for
  // permission if it wasn't primed when the Studio opened); the next tap stops
  // and saves the captured clip as a track (PRD §4.7).
  const toggleRecord = async () => {
    if (mic.recording) {
      const result = await mic.stop();
      if (!result) return;
      void addTrack(
        {
          name: 'Mic recording',
          startTime: 0,
          duration: result.duration,
          gain: 0.8,
          muted: false,
          solo: false,
          source: 'mic',
        },
        result.blob,
      );
    } else {
      await mic.start();
    }
  };

  return (
    <Sheet open={open} onClose={onClose} title="Audio">
      <input
        ref={fileInput}
        type="file"
        accept="audio/*"
        className="hidden"
        aria-label="Import audio file"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) importAudio(file);
          e.target.value = '';
        }}
      />

      {tracks.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-8 text-center text-on-surface-muted">
          <Icon name="library_music" className="text-5xl" />
          <p className="font-semibold">Add your first track</p>
          <p className="text-sm">Record narration or import a sound file.</p>
        </div>
      ) : (
        <ul className="space-y-3">
          {tracks.map((track) => (
            <TrackRow
              key={track.id}
              track={track}
              audible={effectiveGain(track, tracks, masterVolume) > 0}
              onRename={(name) => renameTrack(track.id, name)}
              onGain={(g) => setTrackGain(track.id, g)}
              onMute={() => toggleMute(track.id)}
              onSolo={() => toggleSolo(track.id)}
              onDelete={() => void removeTrack(track.id)}
            />
          ))}
        </ul>
      )}

      <div className="mt-4 border-t border-outline/20 pt-4">
        <div className="mb-1 flex items-center justify-between">
          <span className="text-sm font-semibold">Master volume</span>
          <span className="text-sm text-on-surface-muted">
            {Math.round(masterVolume * 100)}%
          </span>
        </div>
        <Slider
          label="Master volume"
          min={0}
          max={100}
          value={Math.round(masterVolume * 100)}
          onChange={(v) => setMasterVolume(v / 100)}
        />
      </div>

      <div className="mt-4 flex gap-2">
        <button
          onClick={() => void toggleRecord()}
          aria-pressed={mic.recording}
          disabled={mic.status === 'requesting'}
          className={`flex flex-1 items-center justify-center gap-2 rounded-xl py-3 font-semibold disabled:opacity-60 ${
            mic.recording
              ? 'bg-red-500 text-white'
              : 'bg-surface-variant hover:brightness-95'
          }`}
        >
          {mic.status === 'requesting' ? (
            <>
              <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-current" />
              Starting…
            </>
          ) : mic.recording ? (
            <>
              <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-white" />
              Stop recording
            </>
          ) : (
            <>
              <Icon name="mic" /> Record with mic
            </>
          )}
        </button>
        <button
          onClick={() => fileInput.current?.click()}
          className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-surface-variant py-3 font-semibold hover:brightness-95"
        >
          <Icon name="upload_file" /> Import audio
        </button>
      </div>
      {mic.status === 'denied' && (
        <p className="mt-2 text-center text-xs text-red-500">
          Microphone access was blocked. Enable it in your browser to record, or
          import an audio file.
        </p>
      )}
      {mic.status === 'unsupported' && (
        <p className="mt-2 text-center text-xs text-on-surface-muted">
          Recording isn’t supported on this browser. You can still import an
          audio file.
        </p>
      )}
    </Sheet>
  );
}

function TrackRow({
  track,
  audible,
  onRename,
  onGain,
  onMute,
  onSolo,
  onDelete,
}: {
  track: AudioTrack;
  audible: boolean;
  onRename: (name: string) => void;
  onGain: (gain: number) => void;
  onMute: () => void;
  onSolo: () => void;
  onDelete: () => void;
}) {
  return (
    <li
      className={`rounded-2xl bg-surface-variant p-3 transition-opacity ${
        audible ? '' : 'opacity-50'
      }`}
    >
      <input
        aria-label={`Track name for ${track.name}`}
        defaultValue={track.name}
        onBlur={(e) => onRename(e.target.value)}
        className="mb-2 w-full bg-transparent font-semibold focus:outline-none"
      />
      <div className="mb-2 flex h-8 items-end gap-0.5" aria-hidden="true">
        {Array.from({ length: 24 }).map((_, i) => (
          <span
            key={i}
            className="flex-1 rounded-sm bg-brand-400/60"
            style={{ height: `${20 + ((i * 37) % 80)}%` }}
          />
        ))}
      </div>
      <Slider
        label={`Volume for ${track.name}`}
        min={0}
        max={100}
        value={Math.round(track.gain * 100)}
        onChange={(v) => onGain(v / 100)}
      />
      <div className="mt-2 flex items-center gap-2">
        <button
          aria-label={track.muted ? 'Unmute' : 'Mute'}
          aria-pressed={track.muted}
          onClick={onMute}
          className={`flex h-9 w-9 items-center justify-center rounded-full ${
            track.muted ? 'bg-brand-500 text-white' : 'hover:bg-surface'
          }`}
        >
          <Icon name={track.muted ? 'volume_off' : 'volume_up'} />
        </button>
        <button
          aria-label="Solo"
          aria-pressed={track.solo}
          onClick={onSolo}
          className={`flex items-center gap-1 rounded-full px-3 py-1.5 text-sm font-semibold ${
            track.solo ? 'bg-amber-500 text-white' : 'hover:bg-surface'
          }`}
        >
          <Icon name="headphones" className="text-base" /> Solo
        </button>
        <span className="flex-1" />
        <button
          aria-label={`Delete track ${track.name}`}
          onClick={onDelete}
          className="flex h-9 w-9 items-center justify-center rounded-full text-red-500 hover:bg-surface"
        >
          <Icon name="delete" />
        </button>
      </div>
    </li>
  );
}
