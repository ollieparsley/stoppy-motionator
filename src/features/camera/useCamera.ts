import { useCallback, useEffect, useRef, useState } from 'react';
import { coverCrop } from '../../lib/crop';
import { requestUserMedia } from '../media/serializeGetUserMedia';
import type { AspectRatio } from '../../types';

export type CameraStatus =
  | 'idle'
  | 'requesting'
  | 'ready'
  | 'denied'
  | 'unsupported';

export interface CapturedFrame {
  blob: Blob;
  width: number;
  height: number;
}

interface UseCameraResult {
  videoRef: React.RefObject<HTMLVideoElement>;
  status: CameraStatus;
  facing: 'environment' | 'user';
  canLock: boolean;
  locked: boolean;
  start: () => Promise<void>;
  stop: () => void;
  flip: () => void;
  toggleLock: () => Promise<void>;
  capture: (aspect: AspectRatio) => Promise<CapturedFrame | null>;
}

function cameraSupported(): boolean {
  return Boolean(globalThis.navigator?.mediaDevices?.getUserMedia);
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
  const [facing, setFacing] = useState<'environment' | 'user'>('environment');
  const [canLock, setCanLock] = useState(false);
  const [locked, setLocked] = useState(false);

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
    try {
      stop();
      const stream = await requestUserMedia({
        video: { facingMode: facing },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => undefined);
      }
      const track = stream.getVideoTracks()[0];
      const caps = track?.getCapabilities?.() as
        | { focusMode?: string[]; exposureMode?: string[] }
        | undefined;
      setCanLock(
        Boolean(
          caps?.focusMode?.includes('manual') ||
          caps?.exposureMode?.includes('manual'),
        ),
      );
      setLocked(false);
      setStatus('ready');
    } catch {
      setStatus('denied');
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
    facing,
    canLock,
    locked,
    start,
    stop,
    flip,
    toggleLock,
    capture,
  };
}
