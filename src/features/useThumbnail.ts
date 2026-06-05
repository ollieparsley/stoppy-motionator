import { useEffect, useState } from 'react';
import { getRepository } from '../store/repository';
import { createObjectURL, revokeObjectURL } from '../lib/object-url';
import type { Project } from '../types';

/**
 * Loads a project's thumbnail (its chosen frame, or last frame) from storage
 * as an object URL, revoking it on cleanup. Returns null while loading or when
 * the project has no frames.
 */
export function useThumbnail(project: Project): string | null {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    let created = '';
    const repo = getRepository();

    (async () => {
      const frames = await repo.listFrames(project.id);
      if (frames.length === 0) return;
      const frame =
        frames.find((f) => f.id === project.thumbnailFrameId) ??
        frames[frames.length - 1];
      const blob = await repo.getFrameBlob(frame.id);
      if (!blob || !active) return;
      created = createObjectURL(blob);
      setUrl(created);
    })();

    return () => {
      active = false;
      if (created) revokeObjectURL(created);
    };
  }, [project.id, project.thumbnailFrameId]);

  return url;
}
