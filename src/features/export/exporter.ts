import type { AudioTrack, Frame, Project } from '../../types';
import { createZip, type ZipEntry } from '../../lib/zip';
import { blobToArrayBuffer } from '../../lib/blob';
import { encodeGif, type GifFrame } from '../../lib/gif';
import { frameIntervalMs } from '../../lib/timing';
import {
  exportDimensions,
  type ExportOptions,
} from '../../lib/export-estimate';
import {
  buildManifest,
  frameFileName,
  serializeManifest,
  trackFileName,
  MANIFEST_NAME,
} from './projectBundle';

export interface ExportContext {
  project: Project;
  frames: Frame[];
  tracks: AudioTrack[];
  getFrameBlob: (id: string) => Promise<Blob | undefined>;
  getTrackBlob: (id: string) => Promise<Blob | undefined>;
}

export type ProgressFn = (fraction: number) => void;

/** Trigger a browser download for a blob. */
export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** True when this environment can share a file via the Web Share API. */
export function canShareFile(blob: Blob, filename: string): boolean {
  if (typeof navigator === 'undefined' || !navigator.canShare) return false;
  const file = new File([blob], filename, {
    type: blob.type || 'application/octet-stream',
  });
  try {
    return navigator.canShare({ files: [file] });
  } catch {
    return false;
  }
}

/** Share a blob via the OS share sheet. Returns false if the user cancelled. */
export async function shareBlob(
  blob: Blob,
  filename: string,
): Promise<boolean> {
  const file = new File([blob], filename, {
    type: blob.type || 'application/octet-stream',
  });
  try {
    await navigator.share({ files: [file], title: filename });
    return true;
  } catch (e) {
    // AbortError = user dismissed the sheet; treat as a non-error no-op.
    if (e instanceof DOMException && e.name === 'AbortError') return false;
    throw e;
  }
}

/** Slugify a project name into a safe file stem. */
export function fileStem(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'animation'
  );
}

async function frameToImageData(
  blob: Blob,
  width: number,
  height: number,
): Promise<ImageData> {
  const bitmap = await createImageBitmap(blob);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close?.();
  return ctx.getImageData(0, 0, width, height);
}

/** Bundle the source JPEGs into a ZIP archive. */
export async function exportFrameZip(
  ctx: ExportContext,
  onProgress: ProgressFn = () => {},
): Promise<Blob> {
  const entries: ZipEntry[] = [];
  for (let i = 0; i < ctx.frames.length; i++) {
    const frame = ctx.frames[i];
    const blob = await ctx.getFrameBlob(frame.id);
    if (blob) {
      const buf = new Uint8Array(await blobToArrayBuffer(blob));
      entries.push({
        name: `${String(i + 1).padStart(4, '0')}.jpg`,
        data: buf,
      });
    }
    onProgress((i + 1) / ctx.frames.length);
  }
  return new Blob([createZip(entries) as BlobPart], {
    type: 'application/zip',
  });
}

/** Bundle the full editable project (manifest + binaries) into one file. */
export async function exportProjectBundle(
  ctx: ExportContext,
  onProgress: ProgressFn = () => {},
): Promise<Blob> {
  const manifest = buildManifest(ctx.project, ctx.frames, ctx.tracks);
  const entries: ZipEntry[] = [
    {
      name: MANIFEST_NAME,
      data: new TextEncoder().encode(serializeManifest(manifest)),
    },
  ];
  const total = ctx.frames.length + ctx.tracks.length || 1;
  let done = 0;
  for (const frame of ctx.frames) {
    const blob = await ctx.getFrameBlob(frame.id);
    if (blob) {
      entries.push({
        name: frameFileName(frame),
        data: new Uint8Array(await blobToArrayBuffer(blob)),
      });
    }
    onProgress(++done / total);
  }
  for (const track of ctx.tracks) {
    const blob = await ctx.getTrackBlob(track.id);
    if (blob) {
      entries.push({
        name: trackFileName(track),
        data: new Uint8Array(await blobToArrayBuffer(blob)),
      });
    }
    onProgress(++done / total);
  }
  return new Blob([createZip(entries) as BlobPart], {
    type: 'application/zip',
  });
}

/** Render the animation into an animated GIF. */
export async function exportGif(
  ctx: ExportContext,
  options: ExportOptions,
  onProgress: ProgressFn = () => {},
): Promise<Blob> {
  const { width, height } = exportDimensions(
    ctx.project.aspectRatio,
    options.resolution,
  );
  const skip = Math.max(1, options.frameSkip);
  const selected = ctx.frames.filter((_, i) => i % skip === 0);
  const delayMs = frameIntervalMs(ctx.project.fps) * skip;
  const gifFrames: GifFrame[] = [];
  for (let i = 0; i < selected.length; i++) {
    const blob = await ctx.getFrameBlob(selected[i].id);
    if (blob) {
      const imageData = await frameToImageData(blob, width, height);
      gifFrames.push({ data: imageData.data, delayMs });
    }
    onProgress((i + 1) / selected.length);
  }
  return new Blob([encodeGif(width, height, gifFrames) as BlobPart], {
    type: 'image/gif',
  });
}

/** Pick the best supported recorder mime type, preferring MP4. */
export function pickVideoMime(): { mime: string; ext: string } {
  const candidates: { mime: string; ext: string }[] = [
    { mime: 'video/mp4;codecs=avc1.42E01E', ext: 'mp4' },
    { mime: 'video/mp4', ext: 'mp4' },
    { mime: 'video/webm;codecs=vp9', ext: 'webm' },
    { mime: 'video/webm', ext: 'webm' },
  ];
  const supported =
    typeof MediaRecorder !== 'undefined'
      ? candidates.find((c) => MediaRecorder.isTypeSupported(c.mime))
      : undefined;
  return supported ?? { mime: '', ext: 'webm' };
}

/**
 * Record the animation to a video via canvas + MediaRecorder. Dependency-free
 * and works wherever MediaRecorder + canvas.captureStream are supported.
 */
export async function exportVideo(
  ctx: ExportContext,
  options: ExportOptions,
  onProgress: ProgressFn = () => {},
): Promise<Blob> {
  if (typeof MediaRecorder === 'undefined') {
    throw new Error('Video export is not supported in this browser.');
  }
  const { width, height } = exportDimensions(
    ctx.project.aspectRatio,
    options.resolution,
  );
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const cctx = canvas.getContext('2d')!;
  const fps = ctx.project.fps;
  const stream = canvas.captureStream(fps);
  const { mime } = pickVideoMime();
  const recorder = new MediaRecorder(
    stream,
    mime ? { mimeType: mime } : undefined,
  );
  const chunks: Blob[] = [];
  recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data);

  recorder.start();
  const interval = frameIntervalMs(fps);
  // Decode and draw frames one at a time, releasing each bitmap immediately so
  // peak memory stays bounded even for long (~300 frame) projects.
  for (let i = 0; i < ctx.frames.length; i++) {
    const blob = await ctx.getFrameBlob(ctx.frames[i].id);
    if (blob) {
      const bmp = await createImageBitmap(blob);
      cctx.clearRect(0, 0, width, height);
      cctx.drawImage(bmp, 0, 0, width, height);
      bmp.close?.();
    }
    onProgress((i + 1) / ctx.frames.length);
    await new Promise((r) => setTimeout(r, interval));
  }
  const blob = await new Promise<Blob>((resolve) => {
    recorder.onstop = () =>
      resolve(new Blob(chunks, { type: mime || 'video/webm' }));
    recorder.stop();
  });
  return blob;
}

/** High-level dispatcher returning the exported blob and a suggested filename. */
export async function runExport(
  ctx: ExportContext,
  options: ExportOptions,
  onProgress: ProgressFn = () => {},
): Promise<{ blob: Blob; filename: string }> {
  const stem = fileStem(ctx.project.name);
  switch (options.format) {
    case 'zip':
      return {
        blob: await exportFrameZip(ctx, onProgress),
        filename: `${stem}-frames.zip`,
      };
    case 'project':
      return {
        blob: await exportProjectBundle(ctx, onProgress),
        filename: `${stem}.stoppy`,
      };
    case 'gif':
      return {
        blob: await exportGif(ctx, options, onProgress),
        filename: `${stem}.gif`,
      };
    case 'mp4': {
      const { ext } = pickVideoMime();
      return {
        blob: await exportVideo(ctx, options, onProgress),
        filename: `${stem}.${ext}`,
      };
    }
  }
}
