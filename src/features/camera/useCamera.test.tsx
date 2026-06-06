import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';
import { useCamera } from './useCamera';
import { resetMediaQueue } from '../media/serializeGetUserMedia';

function fakeTrack(capabilities: Record<string, unknown> = {}) {
  return {
    stop: vi.fn(),
    getCapabilities: () => capabilities,
    applyConstraints: vi.fn().mockResolvedValue(undefined),
  };
}

function fakeStream(track = fakeTrack()) {
  return {
    getTracks: () => [track],
    getVideoTracks: () => [track],
  } as unknown as MediaStream;
}

function stubMediaDevices(getUserMedia: ReturnType<typeof vi.fn>) {
  vi.stubGlobal('navigator', { mediaDevices: { getUserMedia } });
}

/** A getUserMedia rejection carrying a DOMException-style `name`. */
function domError(name: string): Error {
  return Object.assign(new Error(name), { name });
}

/** Attach a fake video element to the hook's ref so capture() can run. */
function attachVideo(
  ref: React.RefObject<HTMLVideoElement>,
  videoWidth = 1920,
  videoHeight = 1080,
) {
  const video = {
    srcObject: null,
    videoWidth,
    videoHeight,
    play: vi.fn().mockResolvedValue(undefined),
  } as unknown as HTMLVideoElement;
  (ref as { current: HTMLVideoElement }).current = video;
  return video;
}

afterEach(() => {
  vi.unstubAllGlobals();
  resetMediaQueue();
});

describe('useCamera', () => {
  it('reports unsupported when getUserMedia is missing', async () => {
    vi.stubGlobal('navigator', {});
    const { result } = renderHook(() => useCamera());
    await act(async () => {
      await result.current.start();
    });
    expect(result.current.status).toBe('unsupported');
  });

  it('reaches ready and detects lock capability', async () => {
    const getUserMedia = vi
      .fn()
      .mockResolvedValue(fakeStream(fakeTrack({ focusMode: ['manual'] })));
    stubMediaDevices(getUserMedia);
    const { result } = renderHook(() => useCamera());
    attachVideo(result.current.videoRef);

    await act(async () => {
      await result.current.start();
    });
    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(result.current.canLock).toBe(true);
    expect(getUserMedia).toHaveBeenCalled();
  });

  it('reports denied when permission is refused', async () => {
    stubMediaDevices(vi.fn().mockRejectedValue(domError('NotAllowedError')));
    const { result } = renderHook(() => useCamera());
    await act(async () => {
      await result.current.start();
    });
    await waitFor(() => expect(result.current.status).toBe('denied'));
    expect(result.current.error).toBe('NotAllowedError');
  });

  it('reports unavailable for a device error rather than blaming permission', async () => {
    stubMediaDevices(vi.fn().mockRejectedValue(domError('NotReadableError')));
    const { result } = renderHook(() => useCamera());
    await act(async () => {
      await result.current.start();
    });
    await waitFor(() => expect(result.current.status).toBe('unavailable'));
    expect(result.current.error).toBe('NotReadableError');
  });

  it('falls back to any camera when the facing constraint is unsatisfiable', async () => {
    const getUserMedia = vi
      .fn()
      .mockRejectedValueOnce(domError('OverconstrainedError'))
      .mockResolvedValueOnce(fakeStream());
    stubMediaDevices(getUserMedia);
    const { result } = renderHook(() => useCamera());
    attachVideo(result.current.videoRef);
    await act(async () => {
      await result.current.start();
    });
    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(getUserMedia).toHaveBeenCalledTimes(2);
    expect(getUserMedia).toHaveBeenLastCalledWith({
      video: true,
      audio: false,
    });
  });

  it('toggles exposure/focus lock when supported', async () => {
    const track = fakeTrack({ exposureMode: ['manual'] });
    stubMediaDevices(vi.fn().mockResolvedValue(fakeStream(track)));
    const { result } = renderHook(() => useCamera());
    attachVideo(result.current.videoRef);
    await act(async () => {
      await result.current.start();
    });
    await act(async () => {
      await result.current.toggleLock();
    });
    expect(track.applyConstraints).toHaveBeenCalled();
    expect(result.current.locked).toBe(true);
  });

  it('flips the facing direction', () => {
    stubMediaDevices(vi.fn().mockResolvedValue(fakeStream()));
    const { result } = renderHook(() => useCamera());
    expect(result.current.facing).toBe('environment');
    act(() => result.current.flip());
    expect(result.current.facing).toBe('user');
  });

  it('captures a cropped frame from the video', async () => {
    stubMediaDevices(vi.fn().mockResolvedValue(fakeStream()));
    const { result } = renderHook(() => useCamera());
    attachVideo(result.current.videoRef, 1920, 1080);

    // Stub the canvas drawing pipeline (jsdom has no 2D context).
    const drawImage = vi.fn();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
      drawImage,
    } as unknown as CanvasRenderingContext2D);
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(
      function (this: HTMLCanvasElement, cb: BlobCallback) {
        cb(new Blob([new Uint8Array(32)], { type: 'image/jpeg' }));
      },
    );

    let frame: Awaited<ReturnType<typeof result.current.capture>> = null;
    await act(async () => {
      frame = await result.current.capture('1:1');
    });
    expect(frame).not.toBeNull();
    // 1:1 crop of a 1920×1080 source → 1080×1080.
    expect(frame!.width).toBe(1080);
    expect(frame!.height).toBe(1080);
    expect(drawImage).toHaveBeenCalled();
  });

  it('returns null from capture when the video never reports size', async () => {
    stubMediaDevices(vi.fn().mockResolvedValue(fakeStream()));
    vi.useFakeTimers();
    const { result } = renderHook(() => useCamera());
    attachVideo(result.current.videoRef, 0, 0);
    let promise: Promise<unknown> = Promise.resolve();
    act(() => {
      promise = result.current.capture('1:1');
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(3500);
    });
    await expect(promise).resolves.toBeNull();
    vi.useRealTimers();
  });
});
