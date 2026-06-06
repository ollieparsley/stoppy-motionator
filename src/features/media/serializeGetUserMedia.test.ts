import { afterEach, describe, expect, it, vi } from 'vitest';
import { requestUserMedia, resetMediaQueue } from './serializeGetUserMedia';

afterEach(() => {
  vi.unstubAllGlobals();
  resetMediaQueue();
});

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('requestUserMedia', () => {
  it('runs requests one at a time, in order', async () => {
    const resolvers: Array<(stream: MediaStream) => void> = [];
    const getUserMedia = vi.fn(
      () => new Promise<MediaStream>((resolve) => resolvers.push(resolve)),
    );
    vi.stubGlobal('navigator', { mediaDevices: { getUserMedia } });

    const p1 = requestUserMedia({ video: true });
    const p2 = requestUserMedia({ audio: true });

    // Only the first request has started; the second waits its turn so the two
    // permission prompts never race.
    await flush();
    expect(getUserMedia).toHaveBeenCalledTimes(1);
    expect(getUserMedia).toHaveBeenLastCalledWith({ video: true });

    resolvers[0]({} as MediaStream);
    await p1;
    await flush();

    expect(getUserMedia).toHaveBeenCalledTimes(2);
    expect(getUserMedia).toHaveBeenLastCalledWith({ audio: true });
    resolvers[1]({} as MediaStream);
    await p2;
  });

  it('still runs the next request after the previous one rejects', async () => {
    const getUserMedia = vi
      .fn()
      .mockRejectedValueOnce(new Error('denied'))
      .mockResolvedValueOnce({} as MediaStream);
    vi.stubGlobal('navigator', { mediaDevices: { getUserMedia } });

    await expect(requestUserMedia({ video: true })).rejects.toThrow('denied');
    await expect(requestUserMedia({ audio: true })).resolves.toBeDefined();
    expect(getUserMedia).toHaveBeenCalledTimes(2);
  });
});
