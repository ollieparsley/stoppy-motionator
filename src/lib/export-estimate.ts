import { ASPECT_DIMENSIONS, type AspectRatio } from '../types';
import { durationSeconds } from './timing';

export type ExportFormat = 'mp4' | 'gif' | 'zip' | 'project';
export type Resolution = '720p' | '1080p';
export type QualityLevel = 'low' | 'medium' | 'high';

/**
 * Pixel target for the shorter edge of each resolution preset, following the
 * convention that "720p"/"1080p" name the number of scan lines on the short
 * side (1280×720 landscape, 720×1280 portrait, 720×720 square).
 */
export const RESOLUTION_HEIGHT: Record<Resolution, number> = {
  '720p': 720,
  '1080p': 1080,
};

/** Approximate video bitrate (bits/sec) per quality preset at 1080p. */
const BITRATE_BY_QUALITY: Record<QualityLevel, number> = {
  low: 2_000_000,
  medium: 5_000_000,
  high: 8_000_000,
};

const AAC_BITRATE = 128_000;

export interface ExportOptions {
  format: ExportFormat;
  resolution: Resolution;
  quality: QualityLevel;
  includeAudio: boolean;
  /** For GIF: render every Nth frame (1 = all frames). */
  frameSkip: number;
}

export const DEFAULT_EXPORT_OPTIONS: ExportOptions = {
  format: 'mp4',
  resolution: '1080p',
  quality: 'high',
  includeAudio: true,
  frameSkip: 1,
};

/** Resolve pixel dimensions for an aspect ratio at a resolution preset. */
export function exportDimensions(
  aspect: AspectRatio,
  resolution: Resolution,
): { width: number; height: number } {
  const { w, h } = ASPECT_DIMENSIONS[aspect];
  const shortEdge = RESOLUTION_HEIGHT[resolution];
  // Scale so the shorter side equals the resolution target, rounded to even
  // numbers (H.264 requires even dimensions).
  let width: number;
  let height: number;
  if (w >= h) {
    // Landscape or square: height is the short edge.
    height = shortEdge;
    width = Math.round(shortEdge * (w / h));
  } else {
    // Portrait: width is the short edge.
    width = shortEdge;
    height = Math.round(shortEdge * (h / w));
  }
  return { width: makeEven(width), height: makeEven(height) };
}

/**
 * Estimate the output file size in bytes for the chosen options. Used for the
 * live "Estimated size" readout in the Export sheet — an approximation, not a
 * guarantee.
 */
export function estimateExportBytes(
  options: ExportOptions,
  frameCount: number,
  fps: number,
  aspect: AspectRatio,
  avgFrameBytes = 250_000,
): number {
  if (frameCount <= 0) return 0;
  const seconds = durationSeconds(frameCount, fps);
  const resolutionScale =
    RESOLUTION_HEIGHT[options.resolution] / RESOLUTION_HEIGHT['1080p'];

  switch (options.format) {
    case 'mp4': {
      const videoBitrate =
        BITRATE_BY_QUALITY[options.quality] * resolutionScale * resolutionScale;
      const audioBits = options.includeAudio ? AAC_BITRATE * seconds : 0;
      return Math.round((videoBitrate * seconds + audioBits) / 8);
    }
    case 'gif': {
      const { width, height } = exportDimensions(aspect, options.resolution);
      const renderedFrames = Math.ceil(
        frameCount / Math.max(1, options.frameSkip),
      );
      // ~1 byte/pixel after palette + LZW compression as a rough heuristic.
      return Math.round(width * height * renderedFrames * 0.5);
    }
    case 'zip':
      return Math.round(frameCount * avgFrameBytes);
    case 'project':
      // Frames + a little metadata overhead.
      return Math.round(frameCount * avgFrameBytes * 1.02);
  }
}

/** Map the 1–3 slider position used by the UI to a quality preset. */
export function qualityFromSlider(value: number): QualityLevel {
  if (value <= 1) return 'low';
  if (value >= 3) return 'high';
  return 'medium';
}

export function sliderFromQuality(quality: QualityLevel): number {
  return quality === 'low' ? 1 : quality === 'medium' ? 2 : 3;
}

function makeEven(n: number): number {
  return n % 2 === 0 ? n : n + 1;
}
