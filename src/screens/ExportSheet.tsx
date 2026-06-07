import { useMemo, useState } from 'react';
import { Sheet } from '../components/ui/Sheet';
import { Button } from '../components/ui/Button';
import { Icon } from '../components/ui/Icon';
import { Slider } from '../components/ui/Slider';
import { ProgressBar } from '../components/ui/ProgressBar';
import { Toggle } from '../components/ui/Toggle';
import { useStudioStore } from '../store/useStudioStore';
import { getRepository } from '../store/repository';
import { orderFrames } from '../lib/frames';
import { formatBytes } from '../lib/format';
import {
  DEFAULT_EXPORT_OPTIONS,
  estimateExportBytes,
  qualityFromSlider,
  sliderFromQuality,
  type ExportFormat,
  type ExportOptions,
  type Resolution,
} from '../lib/export-estimate';
import {
  canShareFile,
  downloadBlob,
  runExport,
  shareBlob,
  type ExportContext,
} from '../features/export/exporter';

interface ExportSheetProps {
  open: boolean;
  onClose: () => void;
}

type Phase = 'idle' | 'exporting' | 'done' | 'error';

const FORMATS: { value: ExportFormat; label: string }[] = [
  { value: 'mp4', label: 'MP4' },
  { value: 'gif', label: 'GIF' },
  { value: 'zip', label: 'Frame ZIP' },
  { value: 'project', label: 'Project File' },
];

/** Export configuration + progress bottom sheet (PRD §4.8, screen §11). */
export function ExportSheet({ open, onClose }: ExportSheetProps) {
  const { project, frames, tracks } = useStudioStore();
  const [options, setOptions] = useState<ExportOptions>(DEFAULT_EXPORT_OPTIONS);
  const [phase, setPhase] = useState<Phase>('idle');
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<{ blob: Blob; filename: string } | null>(
    null,
  );
  const [error, setError] = useState<string | null>(null);

  const estimate = useMemo(() => {
    if (!project) return 0;
    return estimateExportBytes(
      options,
      frames.length,
      project.fps,
      project.aspectRatio,
    );
  }, [options, frames.length, project]);

  const shareable = useMemo(
    () => (result ? canShareFile(result.blob, result.filename) : false),
    [result],
  );

  if (!project) return null;
  const set = (patch: Partial<ExportOptions>) =>
    setOptions((o) => ({ ...o, ...patch }));

  const runIt = async () => {
    setPhase('exporting');
    setProgress(0);
    setError(null);
    const ctx: ExportContext = {
      project,
      // Reverse once at the choke-point: every exporter iterates ctx.frames in
      // array order, so GIF/video/ZIP all come out reversed consistently.
      frames: orderFrames(frames, project.reverse),
      tracks,
      getFrameBlob: (id) => getRepository().getFrameBlob(id),
      getTrackBlob: (id) => getRepository().getTrackBlob(id),
    };
    try {
      const out = await runExport(ctx, options, setProgress);
      setResult(out);
      setPhase('done');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Export failed.');
      setPhase('error');
    }
  };

  const reset = () => {
    setPhase('idle');
    setResult(null);
    setError(null);
  };

  const onShare = async () => {
    if (!result) return;
    try {
      // Cancel returns false: stay on the done screen, no error.
      await shareBlob(result.blob, result.filename);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Share failed.');
      setPhase('error');
    }
  };

  const close = () => {
    if (phase === 'exporting') return;
    reset();
    onClose();
  };

  return (
    <Sheet
      open={open}
      onClose={close}
      title="Export"
      dismissible={phase !== 'exporting'}
    >
      {phase === 'idle' && (
        <div className="flex flex-col gap-5">
          <div
            className="grid grid-cols-4 gap-2"
            role="tablist"
            aria-label="Export format"
          >
            {FORMATS.map((f) => (
              <button
                key={f.value}
                role="tab"
                aria-selected={options.format === f.value}
                onClick={() => set({ format: f.value })}
                className={`rounded-xl px-2 py-2.5 text-xs font-semibold transition-colors ${
                  options.format === f.value
                    ? 'bg-brand-500 text-white'
                    : 'bg-surface-variant text-on-surface-muted'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {(options.format === 'mp4' || options.format === 'gif') && (
            <div>
              <span className="mb-2 block text-sm font-semibold">
                Resolution
              </span>
              <div className="flex gap-2">
                {(['720p', '1080p'] as Resolution[]).map((res) => (
                  <button
                    key={res}
                    aria-pressed={options.resolution === res}
                    onClick={() => set({ resolution: res })}
                    className={`flex-1 rounded-xl py-2.5 font-semibold ${
                      options.resolution === res
                        ? 'bg-brand-500 text-white'
                        : 'bg-surface-variant'
                    }`}
                  >
                    {res}
                  </button>
                ))}
              </div>
            </div>
          )}

          {options.format === 'mp4' && (
            <>
              <div>
                <div className="mb-1 flex justify-between text-sm font-semibold">
                  <span>Quality</span>
                  <span className="capitalize text-on-surface-muted">
                    {options.quality}
                  </span>
                </div>
                <Slider
                  label="Quality"
                  min={1}
                  max={3}
                  value={sliderFromQuality(options.quality)}
                  onChange={(v) => set({ quality: qualityFromSlider(v) })}
                />
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-sm font-semibold">
                  <Icon name="volume_up" /> Include audio
                </span>
                <Toggle
                  label="Include audio"
                  checked={options.includeAudio && tracks.length > 0}
                  onChange={(v) => set({ includeAudio: v })}
                />
              </div>
            </>
          )}

          {options.format === 'gif' && (
            <div>
              <div className="mb-1 flex justify-between text-sm font-semibold">
                <span>Frame skip</span>
                <span className="text-on-surface-muted">
                  every {options.frameSkip}
                  {options.frameSkip === 1
                    ? 'st'
                    : options.frameSkip === 2
                      ? 'nd'
                      : 'rd'}{' '}
                  frame
                </span>
              </div>
              <Slider
                label="Frame skip"
                min={1}
                max={3}
                value={options.frameSkip}
                onChange={(v) => set({ frameSkip: v })}
              />
            </div>
          )}

          {options.format === 'project' && (
            <p className="text-sm text-on-surface-muted">
              Saves the full editable project — frames, audio and settings — as
              a single file you can re-import later or move to another device.
            </p>
          )}
          {options.format === 'zip' && (
            <p className="text-sm text-on-surface-muted">
              Saves every source frame as a numbered JPEG in a ZIP archive.
            </p>
          )}

          <p className="flex items-center gap-1.5 text-sm text-on-surface-muted">
            <Icon name="info" className="text-base" /> Estimated size: ~
            {formatBytes(estimate)}
          </p>

          <Button
            size="lg"
            fullWidth
            onClick={runIt}
            disabled={frames.length === 0}
          >
            Export
          </Button>
        </div>
      )}

      {phase === 'exporting' && (
        <div className="flex flex-col gap-4 py-4">
          <p className="text-center font-semibold">
            Exporting… {Math.round(progress * 100)}%
          </p>
          <ProgressBar value={progress} label="Export progress" />
          <p className="text-center text-sm text-on-surface-muted">
            This runs entirely on your device.
          </p>
        </div>
      )}

      {phase === 'done' && result && (
        <div className="flex flex-col items-center gap-4 py-4 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-green-500/20">
            <Icon
              name="check_circle"
              className="text-4xl text-green-500"
              filled
            />
          </div>
          <div>
            <p className="font-bold">Export complete</p>
            <p className="text-sm text-on-surface-muted">
              {result.filename} · {formatBytes(result.blob.size)}
            </p>
          </div>
          <div className="flex w-full flex-col gap-2">
            {shareable && (
              <Button fullWidth onClick={onShare}>
                <Icon name="ios_share" /> Share
              </Button>
            )}
            <Button
              variant={shareable ? 'ghost' : 'primary'}
              fullWidth
              onClick={() => downloadBlob(result.blob, result.filename)}
            >
              <Icon name="download" /> Save
            </Button>
            <Button variant="ghost" fullWidth onClick={reset}>
              Export again
            </Button>
          </div>
        </div>
      )}

      {phase === 'error' && (
        <div className="flex flex-col items-center gap-4 py-4 text-center">
          <Icon name="error" className="text-4xl text-red-500" />
          <p className="text-sm text-on-surface-muted">{error}</p>
          <Button fullWidth onClick={reset}>
            Try again
          </Button>
        </div>
      )}
    </Sheet>
  );
}
