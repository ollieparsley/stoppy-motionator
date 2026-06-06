import { describe, expect, it } from 'vitest';
import {
  createProject,
  duplicateProjectMeta,
  validateProjectName,
} from './project-factory';
import { DEFAULT_SETTINGS, type GlobalSettings } from '../types';

const settings: GlobalSettings = {
  ...DEFAULT_SETTINGS,
  defaultGridEnabled: true,
};

describe('createProject', () => {
  it('builds a project from input and defaults', () => {
    const p = createProject(
      { name: '  Robot Adventure ', aspectRatio: '9:16', fps: 12 },
      settings,
      1000,
    );
    expect(p.name).toBe('Robot Adventure');
    expect(p.aspectRatio).toBe('9:16');
    expect(p.fps).toBe(12);
    expect(p.gridEnabled).toBe(true);
    expect(p.createdAt).toBe(1000);
    expect(p.updatedAt).toBe(1000);
    expect(p.onion.enabled).toBe(false);
    expect(p.id).toBeTruthy();
  });
  it('clamps fps and falls back to a name', () => {
    const p = createProject(
      { name: '   ', aspectRatio: '1:1', fps: 99 },
      settings,
    );
    expect(p.fps).toBe(30);
    expect(p.name).toBe('Untitled');
  });
  it('gives each project an independent onion config', () => {
    const a = createProject(
      { name: 'A', aspectRatio: '1:1', fps: 12 },
      settings,
    );
    const b = createProject(
      { name: 'B', aspectRatio: '1:1', fps: 12 },
      settings,
    );
    expect(a.onion).not.toBe(b.onion);
  });
});

describe('duplicateProjectMeta', () => {
  it('copies with a new id and suffixed name', () => {
    const original = createProject(
      { name: 'Clay Dino', aspectRatio: '16:9', fps: 10 },
      settings,
      500,
    );
    const copy = duplicateProjectMeta(original, 2000);
    expect(copy.id).not.toBe(original.id);
    expect(copy.name).toBe('Clay Dino (copy)');
    expect(copy.aspectRatio).toBe('16:9');
    expect(copy.createdAt).toBe(2000);
    expect(copy.thumbnailFrameId).toBeUndefined();
    expect(copy.onion).not.toBe(original.onion);
  });
});

describe('validateProjectName', () => {
  it('rejects empty names', () => {
    expect(validateProjectName('')).toMatch(/enter a project name/i);
    expect(validateProjectName('   ')).toMatch(/enter a project name/i);
  });
  it('rejects overly long names', () => {
    expect(validateProjectName('x'.repeat(41))).toMatch(/40 characters/i);
  });
  it('accepts valid names', () => {
    expect(validateProjectName('My animation')).toBeNull();
  });
});
