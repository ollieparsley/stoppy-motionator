import { useEffect, useState } from 'react';
import { getRepository } from '../store/repository';

/** Loads the number of frames stored for a project (for the card badge). */
export function useFrameCount(projectId: string): number {
  const [count, setCount] = useState(0);
  useEffect(() => {
    let active = true;
    getRepository()
      .listFrames(projectId)
      .then((frames) => {
        if (active) setCount(frames.length);
      });
    return () => {
      active = false;
    };
  }, [projectId]);
  return count;
}
