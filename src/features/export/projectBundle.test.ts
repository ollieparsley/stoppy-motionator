import { describe, expect, it } from 'vitest';
import {
  BUNDLE_VERSION,
  buildManifest,
  frameFileName,
  parseManifest,
  serializeManifest,
  trackFileName,
} from './projectBundle';
import { DEFAULT_ONION, type Frame, type Project } from '../../types';

const project: Project = {
  id: 'p1',
  name: 'Bundle Test',
  aspectRatio: '1:1',
  fps: 12,
  createdAt: 1,
  updatedAt: 2,
  gridEnabled: false,
  onion: { ...DEFAULT_ONION },
};

const frame: Frame = {
  id: 'abc',
  projectId: 'p1',
  order: 3,
  width: 100,
  height: 100,
  source: 'capture',
  createdAt: 1,
};

describe('file names', () => {
  it('zero-pads the frame order', () => {
    expect(frameFileName(frame)).toBe('frames/0003-abc.jpg');
  });
  it('names track files by id', () => {
    expect(
      trackFileName({
        id: 't1',
        projectId: 'p1',
        name: 'x',
        startTime: 0,
        duration: 1,
        gain: 1,
        muted: false,
        solo: false,
        source: 'import',
      }),
    ).toBe('audio/t1.bin');
  });
});

describe('manifest round-trip', () => {
  it('builds, serialises and parses a manifest', () => {
    const manifest = buildManifest(project, [frame], []);
    expect(manifest.version).toBe(BUNDLE_VERSION);
    const parsed = parseManifest(serializeManifest(manifest));
    expect(parsed.project.name).toBe('Bundle Test');
    expect(parsed.frames).toHaveLength(1);
    expect(parsed.tracks).toEqual([]);
  });

  it('defaults missing tracks to an empty array', () => {
    const json = JSON.stringify({ version: 1, project, frames: [frame] });
    expect(parseManifest(json).tracks).toEqual([]);
  });

  it('rejects invalid JSON', () => {
    expect(() => parseManifest('not json')).toThrow(/not a valid/i);
  });

  it('rejects structurally invalid manifests', () => {
    expect(() => parseManifest('{"version":1}')).toThrow(/not a valid/i);
  });

  it('rejects bundles from a newer app version', () => {
    const json = JSON.stringify({
      version: BUNDLE_VERSION + 1,
      project,
      frames: [],
    });
    expect(() => parseManifest(json)).toThrow(/newer version/i);
  });
});
