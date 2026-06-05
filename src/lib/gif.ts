/**
 * Compact, dependency-free animated GIF89a encoder. Uses a fixed 3-3-2 RGB
 * palette (256 colours) so no quantisation pass is needed — good enough for
 * quick-share clips (PRD §4.8) while staying small and fully unit-testable.
 */

/** Build the fixed 256-entry 3-3-2 RGB global colour table (768 bytes). */
export function buildPalette(): Uint8Array {
  const palette = new Uint8Array(256 * 3);
  for (let i = 0; i < 256; i++) {
    const r = (i >> 5) & 0b111;
    const g = (i >> 2) & 0b111;
    const b = i & 0b11;
    palette[i * 3] = Math.round((r * 255) / 7);
    palette[i * 3 + 1] = Math.round((g * 255) / 7);
    palette[i * 3 + 2] = Math.round((b * 255) / 3);
  }
  return palette;
}

/** Map an RGBA pixel buffer to 3-3-2 palette indices. */
export function quantize(rgba: Uint8ClampedArray | Uint8Array): Uint8Array {
  const out = new Uint8Array(rgba.length / 4);
  for (let i = 0, p = 0; i < rgba.length; i += 4, p++) {
    const r = rgba[i] >> 5;
    const g = rgba[i + 1] >> 5;
    const b = rgba[i + 2] >> 6;
    out[p] = (r << 5) | (g << 2) | b;
  }
  return out;
}

/** Variable-width LZW compression as used by the GIF image data blocks. */
export function lzwEncode(
  indices: Uint8Array,
  minCodeSize: number,
): Uint8Array {
  const clearCode = 1 << minCodeSize;
  const eoiCode = clearCode + 1;
  let codeSize = minCodeSize + 1;
  let dict = new Map<string, number>();
  let nextCode = eoiCode + 1;

  const out: number[] = [];
  let bitBuffer = 0;
  let bitCount = 0;

  const writeCode = (code: number) => {
    bitBuffer |= code << bitCount;
    bitCount += codeSize;
    while (bitCount >= 8) {
      out.push(bitBuffer & 0xff);
      bitBuffer >>= 8;
      bitCount -= 8;
    }
  };

  const resetDict = () => {
    dict = new Map();
    for (let i = 0; i < clearCode; i++) dict.set(String(i), i);
    nextCode = eoiCode + 1;
    codeSize = minCodeSize + 1;
  };

  resetDict();
  writeCode(clearCode);

  let current = String(indices[0]);
  for (let i = 1; i < indices.length; i++) {
    const k = indices[i];
    const combined = current + ',' + k;
    if (dict.has(combined)) {
      current = combined;
    } else {
      writeCode(dict.get(current)!);
      dict.set(combined, nextCode++);
      if (nextCode > 1 << codeSize && codeSize < 12) codeSize++;
      if (nextCode > 4095) {
        writeCode(clearCode);
        resetDict();
      }
      current = String(k);
    }
  }
  writeCode(dict.get(current)!);
  writeCode(eoiCode);
  if (bitCount > 0) out.push(bitBuffer & 0xff);

  return Uint8Array.from(out);
}

export interface GifFrame {
  data: Uint8ClampedArray | Uint8Array;
  delayMs: number;
}

/** Encode frames (RGBA buffers, all the same size) into an animated GIF. */
export function encodeGif(
  width: number,
  height: number,
  frames: GifFrame[],
): Uint8Array {
  const palette = buildPalette();
  const parts: number[] = [];
  const push = (...bytes: number[]) => parts.push(...bytes);
  const writeU16 = (v: number) => push(v & 0xff, (v >> 8) & 0xff);

  // Header + Logical Screen Descriptor.
  for (const ch of 'GIF89a') push(ch.charCodeAt(0));
  writeU16(width);
  writeU16(height);
  push(0xf7, 0, 0); // global colour table, 256 entries, 8 bpp
  parts.push(...palette);

  // Netscape looping extension.
  push(0x21, 0xff, 0x0b);
  for (const ch of 'NETSCAPE2.0') push(ch.charCodeAt(0));
  push(0x03, 0x01, 0x00, 0x00, 0x00);

  const minCodeSize = 8;
  for (const frame of frames) {
    const delayCs = Math.max(1, Math.round(frame.delayMs / 10));
    // Graphic Control Extension.
    push(0x21, 0xf9, 0x04, 0x00, delayCs & 0xff, (delayCs >> 8) & 0xff, 0, 0);
    // Image Descriptor.
    push(0x2c);
    writeU16(0);
    writeU16(0);
    writeU16(width);
    writeU16(height);
    push(0x00);
    push(minCodeSize);
    const compressed = lzwEncode(quantize(frame.data), minCodeSize);
    for (let i = 0; i < compressed.length; i += 255) {
      const chunk = compressed.subarray(i, i + 255);
      push(chunk.length);
      parts.push(...chunk);
    }
    push(0x00); // block terminator
  }

  push(0x3b); // trailer
  return Uint8Array.from(parts);
}
