import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  downloadBlob,
  exportFrameZip,
  exportProjectBundle,
  exportGif,
  exportVideo,
  runExport,
  type ExportContext,
} from './exporter';
import { DEFAULT_EXPORT_OPTIONS } from '../../lib/export-estimate';
import { blobToArrayBuffer } from '../../lib/blob';
import { DEFAULT_ONION, type Frame, type Project } from '../../types';

async function blobText(blob: Blob): Promise<string> {
  return new TextDecoder().decode(await blobToArrayBuffer(blob));
}

const project: Project = {
  id: 'p1',
  name: 'Robot Adventure',
  aspectRatio: '1:1',
  fps: 12,
  createdAt: 1,
  updatedAt: 2,
  gridEnabled: false,
  onion: { ...DEFAULT_ONION },
};

function frames(n: number): Frame[] {
  return Array.from({ length: n }, (_, i) => ({
    id: `f${i}`,
    projectId: 'p1',
    order: i,
    width: 10,
    height: 10,
    source: 'capture' as const,
    createdAt: i,
    bytes: 10,
  }));
}

function ctx(n: number): ExportContext {
  return {
    project,
    frames: frames(n),
    tracks: [],
    getFrameBlob: async () => new Blob([new Uint8Array(64)]),
    getTrackBlob: async () => undefined,
  };
}

/** Mock the canvas 2D pipeline jsdom doesn't implement. */
function stubCanvas() {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    drawImage: vi.fn(),
    clearRect: vi.fn(),
    getImageData: (_x: number, _y: number, w: number, h: number) => ({
      data: new Uint8ClampedArray(w * h * 4),
      width: w,
      height: h,
    }),
  } as unknown as CanvasRenderingContext2D);
}

afterEach(() => vi.restoreAllMocks());

describe('exportFrameZip', () => {
  it('produces a non-empty zip and reports full progress', async () => {
    const progress: number[] = [];
    const blob = await exportFrameZip(ctx(3), (p) => progress.push(p));
    expect(blob.type).toBe('application/zip');
    expect(blob.size).toBeGreaterThan(0);
    expect(progress.at(-1)).toBe(1);
  });
});

describe('exportProjectBundle', () => {
  it('bundles the manifest and frames', async () => {
    const blob = await exportProjectBundle(ctx(2));
    expect(blob.type).toBe('application/zip');
    const text = await blobText(blob);
    expect(text).toContain('project.json');
    expect(text).toContain('Robot Adventure');
  });
});

describe('exportGif', () => {
  it('renders frames into a GIF', async () => {
    stubCanvas();
    // Skip to every 2nd frame at 720p to keep the encode quick in CI.
    const blob = await exportGif(ctx(3), {
      ...DEFAULT_EXPORT_OPTIONS,
      format: 'gif',
      resolution: '720p',
      frameSkip: 2,
    });
    expect(blob.type).toBe('image/gif');
    const header = new Uint8Array(await blobToArrayBuffer(blob)).slice(0, 6);
    expect(String.fromCharCode(...header)).toBe('GIF89a');
  });
});

describe('exportVideo', () => {
  it('throws when MediaRecorder is unavailable', async () => {
    vi.stubGlobal('MediaRecorder', undefined);
    await expect(exportVideo(ctx(2), DEFAULT_EXPORT_OPTIONS)).rejects.toThrow(
      /not supported/i,
    );
    vi.unstubAllGlobals();
  });

  it('records the canvas to a video blob', async () => {
    stubCanvas();
    (
      HTMLCanvasElement.prototype as unknown as {
        captureStream: () => MediaStream;
      }
    ).captureStream = () => ({}) as MediaStream;

    class MockRecorder {
      static isTypeSupported = () => false;
      ondataavailable: ((e: { data: Blob }) => void) | null = null;
      onstop: (() => void) | null = null;
      start() {
        this.ondataavailable?.({ data: new Blob([new Uint8Array(8)]) });
      }
      stop() {
        this.onstop?.();
      }
    }
    vi.stubGlobal('MediaRecorder', MockRecorder);

    const blob = await exportVideo(ctx(2), DEFAULT_EXPORT_OPTIONS);
    expect(blob.size).toBeGreaterThan(0);
    vi.unstubAllGlobals();
  });
});

describe('runExport', () => {
  it('names the output per format', async () => {
    const zip = await runExport(ctx(2), {
      ...DEFAULT_EXPORT_OPTIONS,
      format: 'zip',
    });
    expect(zip.filename).toBe('robot-adventure-frames.zip');

    const proj = await runExport(ctx(2), {
      ...DEFAULT_EXPORT_OPTIONS,
      format: 'project',
    });
    expect(proj.filename).toBe('robot-adventure.stoppy');
  });
});

describe('downloadBlob', () => {
  it('creates and clicks a download anchor', () => {
    vi.stubGlobal('URL', {
      createObjectURL: () => 'blob:fake',
      revokeObjectURL: vi.fn(),
    });
    const click = vi.fn();
    const realCreate = document.createElement.bind(document);
    vi.spyOn(document, 'createElement').mockImplementation((tag: string) => {
      const el = realCreate(tag);
      if (tag === 'a') el.click = click;
      return el;
    });

    downloadBlob(new Blob(['x']), 'out.zip');
    expect(click).toHaveBeenCalled();
    vi.unstubAllGlobals();
  });
});
