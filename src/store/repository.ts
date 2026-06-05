import {
  Repository,
  createMemoryRepository,
  createRepository,
} from '../lib/storage/repository';

/**
 * Module-level repository singleton. The app initialises it once at startup;
 * tests can swap in an in-memory repository via {@link setRepository}.
 */
let instance: Repository | null = null;

export function setRepository(repo: Repository): void {
  instance = repo;
}

export function getRepository(): Repository {
  if (!instance) {
    // Safety net: never crash if a consumer reads before init.
    instance = createMemoryRepository();
  }
  return instance;
}

/** Initialise the best available repository (idempotent). */
export async function initRepository(): Promise<Repository> {
  if (!instance) instance = await createRepository();
  return instance;
}
