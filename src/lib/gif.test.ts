import { describe, expect, it } from 'vitest';
import { buildPalette, encodeGif, lzwEncode, quantize } from './gif';

/** Reference GIF-LZW decoder used to verify the encoder round-trips. */
function lzwDecode(bytes: Uint8Array, minCodeSize: number): number[] {
  const clearCode = 1 << minCodeSize;
  const eoiCode = clearCode + 1;
  let codeSize = minCodeSize + 1;
  let dict: number[][] = [];
  const resetDict = () => {
    dict = [];
    for (let i = 0; i < clearCode; i++) dict.push([i]);
    dict.push([]); // clear
    dict.push([]); // eoi
    codeSize = minCodeSize + 1;
  };
  resetDict();

  const out: number[] = [];
  let bitBuffer = 0;
  let bitCount = 0;
  let pos = 0;
  let prev: number[] | null = null;

  const readCode = (): number => {
    while (bitCount < codeSize) {
      bitBuffer |= (bytes[pos++] ?? 0) << bitCount;
      bitCount += 8;
    }
    const code = bitBuffer & ((1 << codeSize) - 1);
    bitBuffer >>= codeSize;
    bitCount -= codeSize;
    return code;
  };

  for (;;) {
    const code = readCode();
    if (code === clearCode) {
      resetDict();
      prev = null;
      continue;
    }
    if (code === eoiCode) break;
    let entry: number[];
    if (code < dict.length) {
      entry = dict[code];
    } else {
      entry = [...prev!, prev![0]];
    }
    out.push(...entry);
    if (prev) {
      dict.push([...prev, entry[0]]);
      if (dict.length === 1 << codeSize && codeSize < 12) codeSize++;
    }
    prev = entry;
  }
  return out;
}

describe('buildPalette', () => {
  it('produces a 256-entry RGB table', () => {
    expect(buildPalette()).toHaveLength(768);
  });
});

describe('quantize', () => {
  it('maps RGBA pixels to one index each', () => {
    const rgba = new Uint8ClampedArray([255, 0, 0, 255, 0, 0, 255, 255]);
    const indices = quantize(rgba);
    expect(indices).toHaveLength(2);
    expect(indices[0]).toBe(0b11100000); // pure red → top 3 R bits set
    expect(indices[1]).toBe(0b00000011); // pure blue → bottom 2 B bits set
  });
});

describe('lzwEncode', () => {
  it('round-trips through a reference decoder', () => {
    const indices = new Uint8Array([1, 1, 1, 2, 3, 3, 3, 3, 2, 1, 0, 0, 5]);
    const encoded = lzwEncode(indices, 8);
    expect(lzwDecode(encoded, 8)).toEqual([...indices]);
  });
  it('round-trips a longer repetitive run', () => {
    const indices = new Uint8Array(500).fill(7);
    indices[250] = 9;
    const encoded = lzwEncode(indices, 8);
    expect(lzwDecode(encoded, 8)).toEqual([...indices]);
  });
});

describe('encodeGif', () => {
  it('writes the GIF89a header and trailer', () => {
    const frame = { data: new Uint8ClampedArray(4 * 4), delayMs: 100 };
    const gif = encodeGif(2, 2, [frame]);
    expect(String.fromCharCode(...gif.slice(0, 6))).toBe('GIF89a');
    expect(gif[gif.length - 1]).toBe(0x3b);
  });
  it('encodes multiple frames into a larger file', () => {
    const px = new Uint8ClampedArray(2 * 2 * 4);
    const one = encodeGif(2, 2, [{ data: px, delayMs: 80 }]);
    const three = encodeGif(2, 2, [
      { data: px, delayMs: 80 },
      { data: px, delayMs: 80 },
      { data: px, delayMs: 80 },
    ]);
    expect(three.length).toBeGreaterThan(one.length);
  });
});
