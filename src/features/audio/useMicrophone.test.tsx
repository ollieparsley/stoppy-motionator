import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';
import { primeMicrophone, useMicrophone } from './useMicrophone';
import { resetMediaQueue } from '../media/serializeGetUserMedia';

function fakeStream() {
  const track = { stop: vi.fn() };
  return {
    track,
    stream: { getTracks: () => [track] } as unknown as MediaStream,
  };
}

let lastRecorder: FakeMediaRecorder | null = null;

class FakeMediaRecorder {
  static isTypeSupported = vi.fn(() => true);
  state = 'inactive';
  mimeType: string;
  ondataavailable: ((e: { data: Blob }) => void) | null = null;
  onstop: (() => void) | null = null;
  constructor(_stream: unknown, options?: { mimeType?: string }) {
    this.mimeType = options?.mimeType ?? 'audio/webm';
    // eslint-disable-next-line @typescript-eslint/no-this-alias
    lastRecorder = this;
  }
  start() {
    this.state = 'recording';
  }
  stop() {
    this.state = 'inactive';
    this.ondataavailable?.({
      data: new Blob([new Uint8Array(16)], { type: 'audio/webm' }),
    });
    this.onstop?.();
  }
}

function stubMedia(getUserMedia: ReturnType<typeof vi.fn>) {
  vi.stubGlobal('navigator', { mediaDevices: { getUserMedia } });
  vi.stubGlobal('MediaRecorder', FakeMediaRecorder);
}

afterEach(() => {
  vi.unstubAllGlobals();
  resetMediaQueue();
  lastRecorder = null;
});

describe('useMicrophone', () => {
  it('reports unsupported when getUserMedia is missing', async () => {
    vi.stubGlobal('navigator', {});
    const { result } = renderHook(() => useMicrophone());
    await act(async () => {
      expect(await result.current.start()).toBe(false);
    });
    expect(result.current.status).toBe('unsupported');
  });

  it('records and resolves a blob on stop', async () => {
    const { stream } = fakeStream();
    stubMedia(vi.fn().mockResolvedValue(stream));
    const { result } = renderHook(() => useMicrophone());

    await act(async () => {
      await result.current.start();
    });
    await waitFor(() => expect(result.current.recording).toBe(true));

    let recording: Awaited<ReturnType<typeof result.current.stop>> = null;
    await act(async () => {
      recording = await result.current.stop();
    });
    expect(recording).not.toBeNull();
    expect(recording!.blob.size).toBeGreaterThan(0);
    expect(result.current.status).toBe('idle');
  });

  it('detaches recorder handlers after stop so late events cannot leak', async () => {
    const { stream } = fakeStream();
    stubMedia(vi.fn().mockResolvedValue(stream));
    const { result } = renderHook(() => useMicrophone());
    await act(async () => {
      await result.current.start();
    });
    await act(async () => {
      await result.current.stop();
    });
    expect(lastRecorder?.ondataavailable).toBeNull();
    expect(lastRecorder?.onstop).toBeNull();
  });

  it('reports denied when permission is refused', async () => {
    stubMedia(vi.fn().mockRejectedValue(new Error('denied')));
    const { result } = renderHook(() => useMicrophone());
    await act(async () => {
      expect(await result.current.start()).toBe(false);
    });
    await waitFor(() => expect(result.current.status).toBe('denied'));
  });

  it('releases the device when a recording is cancelled', async () => {
    const { track, stream } = fakeStream();
    stubMedia(vi.fn().mockResolvedValue(stream));
    const { result } = renderHook(() => useMicrophone());
    await act(async () => {
      await result.current.start();
    });
    act(() => result.current.cancel());
    expect(track.stop).toHaveBeenCalled();
    expect(result.current.status).toBe('idle');
  });
});

describe('primeMicrophone', () => {
  it('requests permission then releases the device', async () => {
    const { track, stream } = fakeStream();
    const getUserMedia = vi.fn().mockResolvedValue(stream);
    stubMedia(getUserMedia);
    await primeMicrophone();
    expect(getUserMedia).toHaveBeenCalledWith({ audio: true });
    expect(track.stop).toHaveBeenCalled();
  });

  it('swallows errors when permission is denied', async () => {
    stubMedia(vi.fn().mockRejectedValue(new Error('denied')));
    await expect(primeMicrophone()).resolves.toBeUndefined();
  });

  it('is a no-op when the mic is unsupported', async () => {
    vi.stubGlobal('navigator', {});
    await expect(primeMicrophone()).resolves.toBeUndefined();
  });
});
