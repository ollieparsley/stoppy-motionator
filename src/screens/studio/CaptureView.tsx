import { useEffect, useRef, useState } from 'react';
import { AspectFrame } from '../../components/AspectFrame';
import { FilmStrip } from '../../components/FilmStrip';
import { Icon } from '../../components/ui/Icon';
import { IconButton } from '../../components/ui/IconButton';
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
  } = useStudioStore();
  const camera = useCamera();
  const fileInput = useRef<HTMLInputElement>(null);
  const [selecting, setSelecting] = useState(false);
  const [capturing, setCapturing] = useState(false);

  useEffect(() => {
    void camera.start();
    return () => camera.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
            className="h-full w-full object-cover"
            data-testid="camera-video"
          />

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
                <div key={i} className="border border-white/30" />
              ))}
            </div>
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
            {camera.canLock && (
              <IconButton
                icon={camera.locked ? 'lock' : 'lock_open'}
                label="Lock exposure and focus"
                active={camera.locked}
                onClick={() => void camera.toggleLock()}
                className="bg-black/40 text-white"
              />
            )}
            <IconButton
              icon="flip_camera_ios"
              label="Flip camera"
              onClick={camera.flip}
              className="bg-black/40 text-white"
            />
          </div>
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
