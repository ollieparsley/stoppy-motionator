import { describe, expect, it } from 'vitest';
import { crc32, createZip } from './zip';

const SIG_LOCAL = 0x04034b50;
const SIG_END = 0x06054b50;

describe('crc32', () => {
  it('matches the known checksum for "123456789"', () => {
    const bytes = new TextEncoder().encode('123456789');
    // Standard CRC-32 check value.
    expect(crc32(bytes)).toBe(0xcbf43926);
  });
  it('returns 0 for empty input', () => {
    expect(crc32(new Uint8Array())).toBe(0);
  });
});

describe('createZip', () => {
  it('starts with a local file header and ends with the EOCD record', () => {
    const zip = createZip([
      { name: 'hello.txt', data: new TextEncoder().encode('hi') },
    ]);
    const view = new DataView(zip.buffer);
    expect(view.getUint32(0, true)).toBe(SIG_LOCAL);
    expect(view.getUint32(zip.length - 22, true)).toBe(SIG_END);
  });

  it('records the number of entries in the EOCD', () => {
    const zip = createZip([
      { name: 'a', data: new Uint8Array([1]) },
      { name: 'b', data: new Uint8Array([2, 3]) },
    ]);
    const view = new DataView(zip.buffer);
    expect(view.getUint16(zip.length - 22 + 10, true)).toBe(2);
  });

  it('embeds the file name and data in the local header section', () => {
    const data = new TextEncoder().encode('payload');
    const zip = createZip([{ name: 'f.bin', data }]);
    const text = new TextDecoder().decode(zip);
    expect(text).toContain('f.bin');
    expect(text).toContain('payload');
  });

  it('produces an (almost) empty archive for no entries', () => {
    const zip = createZip([]);
    expect(zip.length).toBe(22); // EOCD only
    const view = new DataView(zip.buffer);
    expect(view.getUint32(0, true)).toBe(SIG_END);
  });
});
