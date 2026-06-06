import { useState } from 'react';
import { Sheet } from '../components/ui/Sheet';
import { Button } from '../components/ui/Button';
import { Slider } from '../components/ui/Slider';
import { useSettingsStore } from '../store/useSettingsStore';
import { validateProjectName } from '../lib/project-factory';
import { clampFps, fpsReadout } from '../lib/timing';
import type { AspectRatio } from '../types';

interface NewProjectDialogProps {
  open: boolean;
  onClose: () => void;
  onCreate: (input: {
    name: string;
    aspectRatio: AspectRatio;
    fps: number;
  }) => void;
}

const RATIOS: { value: AspectRatio; label: string; box: string }[] = [
  { value: '1:1', label: '1:1', box: 'h-12 w-12' },
  { value: '9:16', label: '9:16', box: 'h-14 w-8' },
  { value: '16:9', label: '16:9', box: 'h-8 w-14' },
];

/** Bottom-sheet dialog collecting the locked-at-creation project settings. */
export function NewProjectDialog({
  open,
  onClose,
  onCreate,
}: NewProjectDialogProps) {
  const defaultFps = useSettingsStore((s) => s.settings.defaultFps);
  const [name, setName] = useState('');
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>('9:16');
  const [fps, setFps] = useState(defaultFps);
  const [error, setError] = useState<string | null>(null);

  const submit = () => {
    const validationError = validateProjectName(name);
    if (validationError) {
      setError(validationError);
      return;
    }
    onCreate({ name: name.trim(), aspectRatio, fps: clampFps(fps) });
    setName('');
    setAspectRatio('9:16');
    setFps(defaultFps);
    setError(null);
  };

  return (
    <Sheet open={open} onClose={onClose} title="New project">
      <div className="flex flex-col gap-6">
        <div>
          <label
            htmlFor="project-name"
            className="mb-1.5 block text-sm font-semibold"
          >
            Name
          </label>
          <input
            id="project-name"
            autoFocus
            maxLength={40}
            placeholder="My animation"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (error) setError(null);
            }}
            className="w-full rounded-xl border border-outline bg-surface px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
          {error && (
            <p role="alert" className="mt-1.5 text-sm text-red-500">
              {error}
            </p>
          )}
        </div>

        <div>
          <span className="mb-2 block text-sm font-semibold">Aspect ratio</span>
          <div
            className="flex gap-3"
            role="radiogroup"
            aria-label="Aspect ratio"
          >
            {RATIOS.map((ratio) => {
              const selected = ratio.value === aspectRatio;
              return (
                <button
                  key={ratio.value}
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setAspectRatio(ratio.value)}
                  className={`flex flex-1 flex-col items-center gap-2 rounded-xl border-2 py-4 transition-colors ${
                    selected
                      ? 'border-brand-500 bg-brand-50'
                      : 'border-outline/40 hover:border-outline'
                  }`}
                >
                  <span
                    className={`rounded ${ratio.box} ${
                      selected ? 'bg-brand-500' : 'bg-outline/50'
                    }`}
                  />
                  <span className="text-sm font-semibold">{ratio.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <span className="text-sm font-semibold">Starting speed</span>
            <span className="text-sm text-on-surface-muted">
              {fpsReadout(fps, 12)}
            </span>
          </div>
          <Slider
            label="Starting frames per second"
            min={1}
            max={30}
            value={fps}
            onChange={setFps}
          />
        </div>

        <div className="flex flex-col gap-2">
          <Button size="lg" fullWidth onClick={submit} disabled={!name.trim()}>
            Create
          </Button>
          <Button variant="ghost" fullWidth onClick={onClose}>
            Cancel
          </Button>
        </div>
      </div>
    </Sheet>
  );
}
