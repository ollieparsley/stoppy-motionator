import '@testing-library/jest-dom/vitest';
import 'fake-indexeddb/auto';
import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';

// Reset the DOM between component tests.
afterEach(() => {
  cleanup();
});

// jsdom lacks createImageBitmap; stub it for import/export code paths.
if (!('createImageBitmap' in globalThis)) {
  globalThis.createImageBitmap = (async () => ({
    width: 100,
    height: 100,
    close: () => {},
  })) as unknown as typeof globalThis.createImageBitmap;
}

// jsdom lacks matchMedia; provide a minimal stub used by theme detection.
if (!globalThis.matchMedia) {
  globalThis.matchMedia = ((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  })) as unknown as typeof globalThis.matchMedia;
}
