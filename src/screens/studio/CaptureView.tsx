import { useEffect, useRef, useState } from 'react';
import { AspectFrame } from '../../components/AspectFrame';
import { FilmStrip } from '../../components/FilmStrip';
import { Icon } from '../../components/ui/Icon';
import { IconButton } from '../../components/ui/IconButton';
import { Slider } from '../../components/ui/Slider';
import { Toggle } from '../../components/ui/Toggle';
import { useCamera } from '../../features/camera/useCamera';
import { useStudioStore } from '../../store/useStudioStore';
import { onionLayers } from '../../lib/onion';
import { pluralize } from '../../lib/format';

/** Studio capture mode: live camera, onion skin, shutter and film strip. */
export function CaptureView() {
  const {
    project,
    frames,
    frameUrls,
    currentIndex,
    selection,
    addFrame,
    retakeLast,
    setCurrentIndex,
    toggleSelect,
    deleteSelected,
    clearSelection,
    toggleGrid,
    setOnion,
  } = useStudioStore();
  const camera = useCamera();
  const fileInput = useRef<HTMLInputElement>(null);
  const [selecting, setSelecting] = useState(false);
  const [capturing, setCapturing] = useState(false);
  const [onionOpen, setOnionOpen] = useState(false);
  const [reticle, setReticle] = useState<{ x: number; y: number } | null>(null);
  const reticleTimer = useRef<ReturnType<typeof setTimeout>>();

  // Don't auto-start the camera: iOS Safari (notably as an installed PWA)
  // ignores a getUserMedia call that isn't tied to a user gesture, so it never
  // prompts and the preview stays black. The camera starts from a "Tap to start
  // camera" tap instead (see the idle overlay below). Just release on unmount.
  useEffect(() => {
    return () => camera.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    return () => clearTimeout(reticleTimer.current);
  }, []);

  // Tap the live preview to focus there, where the device supports it. Maps the
  // tap into the video element's normalized space; useCamera remaps that into
  // the camera's native frame. No-op (and no reticle) where unsupported.
  const focusOnTap = (e: React.PointerEvent<HTMLElement>) => {
    if (camera.status !== 'ready' || !camera.canFocusPoint || !project) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    void camera.focusAt(nx, ny, project.aspectRatio);
    setReticle({ x: e.clientX - rect.left, y: e.clientY - rect.top });
    clearTimeout(reticleTimer.current);
    reticleTimer.current = setTimeout(() => setReticle(null), 800);
  };

  if (!project) return null;

  const onion = project.onion;
  // In capture mode the live camera is a virtual frame sitting just after the
  // last captured one: a new shot always appends to the end (the film-strip
  // selection is only for reviewing). So anchor the onion skin at that live
  // slot — it ghosts the most recent frame(s) you're lining the next shot up
  // against. "Future" layers never resolve, and past indices stay within the
  // real 0..frames.length-1 range, so no out-of-bounds access occurs.
  const liveSlot = frames.length;
  const layers = onionLayers(liveSlot, liveSlot + 1, onion);

  const shoot = async () => {
    setCapturing(true);
    const shot = await camera.capture(project.aspectRatio);
    if (shot) {
      await addFrame({
        blob: shot.blob,
        width: shot.width,
        height: shot.height,
        source: 'capture',
      });
    }
    setCapturing(false);
  };

  const importFiles = async (files: FileList) => {
    for (const file of Array.from(files)) {
      const bitmap = await createImageBitmap(file).catch(() => null);
      await addFrame({
        blob: file,
        width: bitmap?.width ?? 0,
        height: bitmap?.height ?? 0,
        source: 'import',
      });
      bitmap?.close?.();
    }
  };

  return (
    <div className="flex flex-1 flex-col min-h-0">
      <div className="relative flex-1 min-h-0">
        <AspectFrame aspect={project.aspectRatio}>
          <video
            ref={camera.videoRef}
            playsInline
            muted
            autoPlay
            onPointerDown={focusOnTap}
            className="h-full w-full object-cover"
            data-testid="camera-video"
          />

          {/* Tap-to-focus reticle: a brief ring at the tapped point. */}
          {reticle && (
            <span
              aria-hidden="true"
              data-testid="focus-reticle"
              className="pointer-events-none absolute h-16 w-16 -translate-x-1/2 -translate-y-1/2 animate-ping rounded-full border-2 border-white/90 shadow-[0_0_4px_rgba(0,0,0,0.6)]"
              style={{ left: reticle.x, top: reticle.y }}
            />
          )}

          {/* Onion-skin overlay of the most recent frame(s). */}
          {onion.enabled &&
            layers.map((layer) => {
              const frame = frames[layer.frameIndex];
              const url = frame && frameUrls[frame.id];
              if (!url) return null;
              return (
                <img
                  key={layer.frameIndex}
                  src={url}
                  alt=""
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 h-full w-full object-cover"
                  style={{ opacity: layer.opacity }}
                />
              );
            })}

          {project.gridEnabled && (
            <div
              className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3"
              data-testid="grid-overlay"
              aria-hidden="true"
            >
              {Array.from({ length: 9 }).map((_, i) => (
                <div
                  key={i}
                  className="border border-white/80 shadow-[0_0_1px_rgba(0,0,0,0.8)]"
                />
              ))}
            </div>
          )}

          {camera.status === 'idle' && (
            <button
              onClick={() => void camera.start()}
              data-testid="start-camera"
              className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 p-6 text-center text-white"
            >
              <Icon name="photo_camera" className="mb-2 text-5xl" />
              <span className="text-base font-semibold">
                Tap to start camera
              </span>
              <span className="mt-1 text-sm text-white/70">
                We’ll ask for camera access.
              </span>
            </button>
          )}
          {camera.status === 'unsupported' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 p-6 text-center text-white">
              <Icon name="videocam_off" className="mb-2 text-4xl" />
              <p className="text-sm">
                Camera unavailable. You can still import photos as frames.
              </p>
            </div>
          )}
          {camera.status === 'denied' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 p-6 text-center text-white">
              <Icon name="no_photography" className="mb-2 text-4xl" />
              <p className="text-sm">
                Camera access was blocked. Allow the camera for this site (tap
                the lock/⋮ icon in the address bar → Permissions) and reload, or
                import photos instead.
              </p>
              <button
                onClick={() => void camera.start()}
                className="mt-3 rounded-full bg-brand-500 px-5 py-2 text-sm font-semibold text-white"
              >
                Try again
              </button>
            </div>
          )}
          {camera.status === 'unavailable' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 p-6 text-center text-white">
              <Icon name="videocam_off" className="mb-2 text-4xl" />
              <p className="text-sm">
                Couldn’t start the camera. It may be in use by another app or
                tab, or no camera was found. Close anything else using it and
                try again, or import photos.
              </p>
              {camera.error && (
                <p className="mt-1 text-xs text-white/60">({camera.error})</p>
              )}
              <button
                onClick={() => void camera.start()}
                className="mt-3 rounded-full bg-brand-500 px-5 py-2 text-sm font-semibold text-white"
              >
                Try again
              </button>
            </div>
          )}
          {camera.status === 'requesting' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/60 p-6 text-center text-white">
              <Icon
                name="photo_camera"
                className="mb-2 animate-pulse text-4xl"
              />
              <p className="text-sm">Waiting for camera permission…</p>
            </div>
          )}

          <div className="absolute right-2 top-2 flex flex-col gap-2">
            <IconButton
              icon="grid_4x4"
              label="Toggle grid"
              active={project.gridEnabled}
              onClick={toggleGrid}
              className="bg-black/40 text-white"
            />
            <IconButton
              icon="layers"
              label="Onion skin settings"
              active={onion.enabled}
              onClick={() => setOnionOpen((v) => !v)}
              className="bg-black/40 text-white"
            />
            <IconButton
              icon="flip_camera_ios"
              label="Flip camera"
              onClick={camera.flip}
              className="bg-black/40 text-white"
            />
          </div>

          {/* Quick onion-skin controls. Only previous frames matter in capture:
              the live shot sits at the end of the timeline, so future layers
              never resolve (see the liveSlot comment above). */}
          {onionOpen && (
            <>
              <div
                className="absolute inset-0"
                aria-hidden="true"
                onClick={() => setOnionOpen(false)}
              />
              <div
                role="dialog"
                aria-label="Onion skin settings"
                className="absolute right-2 top-[10.5rem] w-56 rounded-2xl bg-black/70 p-3 text-white backdrop-blur-sm"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold">Onion skin</span>
                  <Toggle
                    checked={onion.enabled}
                    onChange={(v) => setOnion({ enabled: v })}
                    label="Onion skin"
                  />
                </div>

                <div className="mt-3">
                  <div className="mb-1 flex items-center justify-between text-xs text-white/80">
                    <span>Opacity</span>
                    <span>{Math.round(onion.opacity * 100)}%</span>
                  </div>
                  <Slider
                    min={0}
                    max={1}
                    step={0.05}
                    value={onion.opacity}
                    onChange={(v) => setOnion({ opacity: v })}
                    label="Onion opacity"
                  />
                </div>

                <div className="mt-3">
                  <div className="mb-1 text-xs text-white/80">
                    Previous frames
                  </div>
                  <div
                    role="group"
                    aria-label="Previous frames"
                    className="flex gap-1"
                  >
                    {[1, 2, 3].map((n) => (
                      <button
                        key={n}
                        type="button"
                        aria-pressed={onion.prevFrames === n}
                        onClick={() => setOnion({ prevFrames: n })}
                        className={[
                          'h-9 flex-1 rounded-full text-sm font-semibold transition-colors',
                          onion.prevFrames === n
                            ? 'bg-brand-500 text-white'
                            : 'bg-white/15 text-white hover:bg-white/25',
                        ].join(' ')}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}
        </AspectFrame>
      </div>

      <div className="bg-surface px-4 pb-4 pt-3">
        <div className="mb-2 flex items-center justify-between text-sm">
          <span className="font-semibold" data-testid="frame-counter">
            {frames.length === 0
              ? 'No frames'
              : `Frame ${currentIndex + 1} of ${frames.length}`}
          </span>
          {selecting ? (
            <div className="flex items-center gap-2">
              <button
                onClick={() =>
                  void deleteSelected().then(() => setSelecting(false))
                }
                disabled={selection.size === 0}
                className="rounded-full bg-red-500 px-3 py-1 text-xs font-semibold text-white disabled:opacity-40"
              >
                Delete {selection.size}
              </button>
              <button
                onClick={() => {
                  clearSelection();
                  setSelecting(false);
                }}
                className="text-xs font-semibold text-on-surface-muted"
              >
                Cancel
              </button>
            </div>
          ) : (
            frames.length > 0 && (
              <button
                onClick={() => setSelecting(true)}
                className="text-xs font-semibold text-brand-500"
              >
                Select
              </button>
            )
          )}
        </div>

        <FilmStrip
          frames={frames}
          frameUrls={frameUrls}
          currentIndex={currentIndex}
          selection={selection}
          selecting={selecting}
          onSelectFrame={setCurrentIndex}
          onToggleSelect={toggleSelect}
        />

        <div className="mt-4 flex items-center justify-center gap-8">
          <IconButton
            icon="undo"
            label="Retake last frame"
            onClick={() => void retakeLast()}
            disabled={frames.length === 0}
          />
          <button
            aria-label="Capture frame"
            onClick={shoot}
            disabled={capturing}
            className="flex h-[72px] w-[72px] items-center justify-center rounded-full border-4 border-brand-500 bg-surface active:scale-95 disabled:opacity-60"
          >
            <span className="h-14 w-14 rounded-full bg-brand-500" />
          </button>
          <IconButton
            icon="add_photo_alternate"
            label="Import photos"
            onClick={() => fileInput.current?.click()}
          />
          <input
            ref={fileInput}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            aria-label="Choose photos to import"
            onChange={(e) => {
              if (e.target.files?.length) void importFiles(e.target.files);
              e.target.value = '';
            }}
          />
        </div>
        <p className="mt-2 text-center text-xs text-on-surface-muted">
          {pluralize(frames.length, 'frame')} captured
        </p>
      </div>
    </div>
  );
}
