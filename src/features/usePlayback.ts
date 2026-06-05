import { useEffect } from 'react';
import { useStudioStore } from '../store/useStudioStore';
import { frameIntervalMs } from '../lib/timing';

/**
 * Drives frame advancement while playing. Each tick advances the current frame
 * at the playback FPS, looping or stopping at the end per the loop setting.
 */
export function usePlayback(): void {
  const isPlaying = useStudioStore((s) => s.isPlaying);
  const playbackFps = useStudioStore((s) => s.playbackFps);
  const loop = useStudioStore((s) => s.loop);
  const frameCount = useStudioStore((s) => s.frames.length);

  useEffect(() => {
    if (!isPlaying || frameCount === 0) return;
    const interval = setInterval(() => {
      const store = useStudioStore.getState();
      const next = store.currentIndex + 1;
      if (next >= frameCount) {
        if (loop) {
          store.setCurrentIndex(0);
        } else {
          store.setCurrentIndex(frameCount - 1);
          store.setPlaying(false);
        }
      } else {
        store.setCurrentIndex(next);
      }
    }, frameIntervalMs(playbackFps));
    return () => clearInterval(interval);
  }, [isPlaying, playbackFps, loop, frameCount]);
}
