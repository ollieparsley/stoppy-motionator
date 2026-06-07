import { useCallback, useEffect, useRef, useState } from 'react';
import { coverCrop, pointOfInterest } from '../../lib/crop';
import { requestUserMedia } from '../media/serializeGetUserMedia';
import type { AspectRatio } from '../../types';

export type CameraStatus =
  | 'idle'
  | 'requesting'
  | 'ready'
  // Permission was actively refused (NotAllowedError / SecurityError).
  | 'denied'
  // A camera exists in the API but couldn't be started: no device, in use by
  // another app, constraints unsatisfiable, or the request was interrupted.
  | 'unavailable'
  | 'unsupported';

export interface CapturedFrame {
  blob: Blob;
  width: number;
  height: number;
}

interface UseCameraResult {
  videoRef: React.RefObject<HTMLVideoElement>;
  status: CameraStatus;
  /** Name of the last getUserMedia failure (e.g. "NotReadableError"), if any. */
  error: string | null;
  facing: 'environment' | 'user';
  canLock: boolean;
  locked: boolean;
  /** Whether the active track supports tap-to-focus (`pointsOfInterest`). */
  canFocusPoint: boolean;
  start: () => Promise<void>;
  stop: () => void;
  flip: () => void;
  toggleLock: () => Promise<void>;
  /** Focus at a tap position normalized 0..1 within the displayed preview. */
  focusAt: (nx: number, ny: number, aspect: AspectRatio) => Promise<void>;
  capture: (aspect: AspectRatio) => Promise<CapturedFrame | null>;
}

function cameraSupported(): boolean {
  return Boolean(globalThis.navigator?.mediaDevices?.getUserMedia);
}

/** A refused-permission error can't be re-prompted; anything else might retry. */
function isPermissionError(name: string | undefined): boolean {
  return name === 'NotAllowedError' || name === 'SecurityError';
}

/**
 * Resolve once the video element reports real dimensions, or after `timeoutMs`.
 * Lets a shutter tap that lands before the camera has warmed up still succeed.
 */
function waitForVideoReady(
  video: HTMLVideoElement,
  timeoutMs = 3000,
): Promise<boolean> {
  if (video.videoWidth > 0) return Promise.resolve(true);
  return new Promise((resolve) => {
    const start = Date.now();
    const check = () => {
      if (video.videoWidth > 0) return resolve(true);
      if (Date.now() - start >= timeoutMs) return resolve(false);
      setTimeout(check, 50);
    };
    check();
  });
}

/**
 * Manages the live camera stream, exposure/focus lock, camera switching and
 * grabbing a frame cropped to the project's locked aspect ratio. Degrades to a
 * clear "unsupported" status where getUserMedia or the constraints are
 * unavailable (PRD §4.2, §7).
 */
export function useCamera(): UseCameraResult {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [status, setStatus] = useState<CameraStatus>('idle');
  const [error, setError] = useState<string | null>(null);
  const [facing, setFacing] = useState<'environment' | 'user'>('environment');
  const [canLock, setCanLock] = useState(false);
  const [locked, setLocked] = useState(false);
  const [canFocusPoint, setCanFocusPoint] = useState(false);

  const stop = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  }, []);

  const start = useCallback(async () => {
    if (!cameraSupported()) {
      setStatus('unsupported');
      return;
    }
    setStatus('requesting');
    setError(null);
    try {
      stop();
      let stream: MediaStream;
      try {
        stream = await requestUserMedia({
          video: { facingMode: facing },
          audio: false,
        });
      } catch (err) {
        // The preferred-camera constraint can be unsatisfiable on some devices
        // (e.g. no rear camera). Retry once with any camera before giving up.
        if ((err as DOMException)?.name === 'OverconstrainedError') {
          stream = await requestUserMedia({ video: true, audio: false });
        } else {
          throw err;
        }
      }
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => undefined);
      }
      const track = stream.getVideoTracks()[0];
      const caps = track?.getCapabilities?.() as
        | {
            focusMode?: string[];
            exposureMode?: string[];
            pointsOfInterest?: unknown;
          }
        | undefined;
      setCanLock(
        Boolean(
          caps?.focusMode?.includes('manual') ||
          caps?.exposureMode?.includes('manual'),
        ),
      );
      // Tap-to-focus needs both a settable point of interest and a focus mode
      // that acts on it. Support is rare (some Android Chrome) and absent on
      // iOS Safari, where this stays false and the UI suppresses the gesture.
      setCanFocusPoint(
        Boolean(
          caps &&
          'pointsOfInterest' in caps &&
          (caps.focusMode?.includes('single-shot') ||
            caps.focusMode?.includes('manual') ||
            caps.focusMode?.includes('continuous')),
        ),
      );
      setLocked(false);
      setStatus('ready');
    } catch (err) {
      // Distinguish a refused permission (which can't be re-prompted) from a
      // device problem (no camera, in use, interrupted) so the UI can guide
      // the user correctly instead of always blaming a "blocked" permission.
      const name = (err as DOMException)?.name ?? 'Error';
      setError(name);
      setStatus(isPermissionError(name) ? 'denied' : 'unavailable');
    }
  }, [facing, stop]);

  const flip = useCallback(() => {
    setFacing((f) => (f === 'environment' ? 'user' : 'environment'));
  }, []);

  const toggleLock = useCallback(async () => {
    const track = streamRef.current?.getVideoTracks()[0];
    if (!track || !canLock) return;
    const next = !locked;
    try {
      await track.applyConstraints({
        advanced: [
          {
            focusMode: next ? 'manual' : 'continuous',
            exposureMode: next ? 'manual' : 'continuous',
          } as MediaTrackConstraintSet,
        ],
      });
      setLocked(next);
    } catch {
      // Some devices report support but reject the constraint; leave unlocked.
      setCanLock(false);
    }
  }, [canLock, locked]);

  const focusAt = useCallback(
    async (nx: number, ny: number, aspect: AspectRatio) => {
      const video = videoRef.current;
      const track = streamRef.current?.getVideoTracks()[0];
      if (!video || !track || !canFocusPoint) return;
      const poi = pointOfInterest(
        nx,
        ny,
        video.videoWidth,
        video.videoHeight,
        aspect,
      );
      try {
        await track.applyConstraints({
          advanced: [
            {
              pointsOfInterest: [poi],
              focusMode: 'single-shot',
            } as MediaTrackConstraintSet,
          ],
        });
      } catch {
        // Reported as supported but rejected the constraint; stop offering it.
        setCanFocusPoint(false);
      }
    },
    [canFocusPoint],
  );

  const capture = useCallback(
    async (aspect: AspectRatio): Promise<CapturedFrame | null> => {
      const video = videoRef.current;
      if (!video) return null;
      // The shutter may be tapped before the stream has reported dimensions;
      // wait briefly for the first frame so an early tap still captures.
      const ready = await waitForVideoReady(video);
      if (!ready) return null;
      const crop = coverCrop(video.videoWidth, video.videoHeight, aspect);
      const canvas = document.createElement('canvas');
      canvas.width = crop.sWidth;
      canvas.height = crop.sHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;
      ctx.drawImage(
        video,
        crop.sx,
        crop.sy,
        crop.sWidth,
        crop.sHeight,
        0,
        0,
        crop.sWidth,
        crop.sHeight,
      );
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.9),
      );
      if (!blob) return null;
      return { blob, width: canvas.width, height: canvas.height };
    },
    [],
  );

  // Restart the stream when the facing direction changes (after first start).
  useEffect(() => {
    if (status === 'ready' || status === 'requesting') void start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [facing]);

  useEffect(() => stop, [stop]);

  return {
    videoRef,
    status,
    error,
    facing,
    canLock,
    locked,
    canFocusPoint,
    start,
    stop,
    flip,
    toggleLock,
    focusAt,
    capture,
  };
}
