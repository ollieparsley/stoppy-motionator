import { useCallback, useEffect, useRef, useState } from 'react';
import { requestUserMedia } from '../media/serializeGetUserMedia';

export type MicStatus =
  | 'idle'
  | 'requesting'
  | 'recording'
  | 'denied'
  | 'unsupported';

export interface MicRecording {
  blob: Blob;
  /** Recorded length in seconds. */
  duration: number;
}

function micSupported(): boolean {
  return (
    Boolean(globalThis.navigator?.mediaDevices?.getUserMedia) &&
    typeof globalThis.MediaRecorder !== 'undefined'
  );
}

/**
 * Best-effort request for microphone permission without holding the device
 * open. Surfaces the browser's permission prompt up front — alongside the
 * camera when the Studio opens — so a later "Record with mic" tap doesn't stall
 * waiting on a prompt. Any failure (denied, unsupported, no gesture) is
 * swallowed: the mic is optional and must never block the camera or capture
 * flow (PRD §4.7).
 */
export async function primeMicrophone(): Promise<void> {
  if (!micSupported()) return;
  try {
    const stream = await requestUserMedia({ audio: true });
    // We only wanted the permission grant; release the device immediately so
    // the OS recording indicator doesn't stay lit through the whole session.
    stream.getTracks().forEach((track) => track.stop());
  } catch {
    // Denied or unavailable — recording will report this when attempted.
  }
}

interface UseMicrophoneResult {
  status: MicStatus;
  recording: boolean;
  /** Open the mic (prompting if needed) and begin recording. */
  start: () => Promise<boolean>;
  /** Finalise the recording and resolve the captured audio, or null. */
  stop: () => Promise<MicRecording | null>;
  /** Abandon an in-progress recording without producing a clip. */
  cancel: () => void;
}

// Prefer Opus-in-WebM where available (Chrome/Firefox/Android); Safari only
// offers MP4/AAC. Falling back to the browser default keeps recording working
// even when none of these are reported as supported.
const MIME_CANDIDATES = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4'];

function pickMimeType(): string | undefined {
  if (typeof MediaRecorder === 'undefined') return undefined;
  return MIME_CANDIDATES.find((type) => MediaRecorder.isTypeSupported?.(type));
}

/**
 * Captures a single microphone recording via getUserMedia + MediaRecorder.
 * `start()` opens the mic (prompting if permission isn't already granted) and
 * begins recording; `stop()` finalises and resolves the recorded audio blob.
 * Degrades to a clear status where the mic or MediaRecorder is unavailable
 * (PRD §4.7, §7).
 */
export function useMicrophone(): UseMicrophoneResult {
  const [status, setStatus] = useState<MicStatus>('idle');
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const startedAtRef = useRef(0);

  const release = useCallback(() => {
    const recorder = recorderRef.current;
    if (recorder) {
      // Detach handlers before discarding the recorder: a dataavailable/stop
      // event can fire asynchronously after release and would otherwise push
      // stale chunks into the next recording's buffer.
      recorder.ondataavailable = null;
      recorder.onstop = null;
    }
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    recorderRef.current = null;
    chunksRef.current = [];
  }, []);

  const start = useCallback(async (): Promise<boolean> => {
    if (!micSupported()) {
      setStatus('unsupported');
      return false;
    }
    setStatus('requesting');
    try {
      const stream = await requestUserMedia({ audio: true });
      streamRef.current = stream;
      const mimeType = pickMimeType();
      const recorder = new MediaRecorder(
        stream,
        mimeType ? { mimeType } : undefined,
      );
      chunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorderRef.current = recorder;
      startedAtRef.current = Date.now();
      recorder.start();
      setStatus('recording');
      return true;
    } catch {
      release();
      setStatus('denied');
      return false;
    }
  }, [release]);

  const stop = useCallback((): Promise<MicRecording | null> => {
    const recorder = recorderRef.current;
    if (!recorder) {
      setStatus('idle');
      return Promise.resolve(null);
    }
    return new Promise((resolve) => {
      recorder.onstop = () => {
        const duration = (Date.now() - startedAtRef.current) / 1000;
        const blob = new Blob(chunksRef.current, {
          type: recorder.mimeType || 'audio/webm',
        });
        release();
        setStatus('idle');
        resolve(blob.size > 0 ? { blob, duration } : null);
      };
      recorder.stop();
    });
  }, [release]);

  const cancel = useCallback(() => {
    const recorder = recorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      // Drop both handlers before stopping so a queued dataavailable can't
      // append to a buffer that may belong to a later recording.
      recorder.ondataavailable = null;
      recorder.onstop = null;
      recorder.stop();
    }
    release();
    setStatus('idle');
  }, [release]);

  // Release the device if the component unmounts mid-recording.
  useEffect(() => cancel, [cancel]);

  return { status, recording: status === 'recording', start, stop, cancel };
}
