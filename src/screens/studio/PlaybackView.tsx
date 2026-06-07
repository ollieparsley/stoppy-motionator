import { AspectFrame } from '../../components/AspectFrame';
import { Icon } from '../../components/ui/Icon';
import { IconButton } from '../../components/ui/IconButton';
import { Slider } from '../../components/ui/Slider';
import { useStudioStore } from '../../store/useStudioStore';
import { usePlayback } from '../../features/usePlayback';
import { orderFrames } from '../../lib/frames';
import { durationSeconds, formatDuration } from '../../lib/timing';

/** Studio playback mode: animated preview, transport and speed control. */
export function PlaybackView({ onCapture }: { onCapture: () => void }) {
  usePlayback();
  const {
    project,
    frames,
    frameUrls,
    currentIndex,
    isPlaying,
    loop,
    playbackFps,
    togglePlay,
    setLoop,
    toggleReverse,
    setPlaybackFps,
    setCurrentIndex,
    goFirst,
    goLast,
    stepNext,
    stepPrev,
  } = useStudioStore();

  if (!project) return null;

  if (frames.length === 0) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
        <Icon name="movie" className="text-6xl text-on-surface-muted" />
        <p className="text-on-surface-muted">No frames yet.</p>
        <button
          onClick={onCapture}
          className="rounded-full bg-brand-500 px-5 py-2.5 font-semibold text-white"
        >
          Switch to Capture
        </button>
      </div>
    );
  }

  // Reverse is a view transform: walk the same index space over a back-to-front
  // copy, so auto-play, the scrubber, step arrows and the counter all reverse
  // together without touching the transport logic (which is index-based).
  const ordered = orderFrames(frames, project.reverse);
  const current = ordered[currentIndex];
  const total = durationSeconds(frames.length, playbackFps);

  return (
    <div className="flex flex-1 flex-col min-h-0">
      <div className="relative flex-1 min-h-0">
        <AspectFrame aspect={project.aspectRatio}>
          {current && frameUrls[current.id] ? (
            <img
              src={frameUrls[current.id]}
              alt={`Frame ${currentIndex + 1}`}
              className="h-full w-full object-cover"
              data-testid="playback-frame"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-white">
              {currentIndex + 1}
            </div>
          )}
        </AspectFrame>
      </div>

      <div className="bg-surface px-4 pb-6 pt-3">
        <p
          className="mb-2 text-center text-sm font-semibold"
          data-testid="playback-counter"
        >
          Frame {currentIndex + 1} / {frames.length} · {formatDuration(total)}
        </p>

        <input
          type="range"
          aria-label="Scrub timeline"
          min={0}
          max={frames.length - 1}
          value={currentIndex}
          onChange={(e) => setCurrentIndex(Number(e.target.value))}
          className="mb-3 h-2 w-full cursor-pointer appearance-none rounded-full bg-surface-variant accent-brand-500"
        />

        <div className="mb-4">
          <div className="mb-1 flex items-center justify-between text-sm">
            <span className="font-semibold">Speed</span>
            <span className="text-on-surface-muted">
              {playbackFps} fps · {formatDuration(total)}
            </span>
          </div>
          <Slider
            label="Playback speed"
            min={1}
            max={30}
            value={playbackFps}
            onChange={setPlaybackFps}
          />
        </div>

        <div className="flex items-center justify-center gap-3">
          <IconButton
            icon="first_page"
            label="First frame"
            onClick={goFirst}
            disabled={currentIndex === 0}
          />
          <IconButton
            icon="chevron_left"
            label="Step back"
            onClick={stepPrev}
            disabled={currentIndex === 0}
          />
          <button
            aria-label={isPlaying ? 'Pause' : 'Play'}
            onClick={togglePlay}
            className="flex h-16 w-16 items-center justify-center rounded-full bg-brand-500 text-white active:scale-95"
          >
            <Icon
              name={isPlaying ? 'pause' : 'play_arrow'}
              className="text-4xl"
              filled
            />
          </button>
          <IconButton
            icon="chevron_right"
            label="Step forward"
            onClick={stepNext}
            disabled={currentIndex === frames.length - 1}
          />
          <IconButton
            icon="last_page"
            label="Last frame"
            onClick={goLast}
            disabled={currentIndex === frames.length - 1}
          />
          <IconButton
            icon="loop"
            label="Loop"
            active={loop}
            onClick={() => setLoop(!loop)}
          />
          <IconButton
            icon="fast_rewind"
            label="Reverse"
            active={!!project.reverse}
            onClick={toggleReverse}
          />
        </div>
      </div>
    </div>
  );
}
