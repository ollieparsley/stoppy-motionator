# Stoppy Motionator — Product Requirements Document

> **Name note:** "Stoppy Motionator" is the working/repo name; final product branding is TBD.

## 1. Overview

A **mobile-first Progressive Web App for casual hobbyist stop-motion animation**. A user mounts their
phone or tablet, frames a shot, captures frames one at a time (or imports photos), uses onion-skinning
to align the next frame, plays back, layers in multiple audio tracks, and exports a finished video —
entirely in the browser with **no account and no server**.

### 1.1 Goals

- Make stop-motion effortless and fun for beginners and families.
- Run fully client-side: private, offline-capable, installable, free to host.
- Use modern web standards (WebCodecs, Web Audio, OPFS/IndexedDB, getUserMedia).

### 1.2 Non-goals (v1)

- **No telemetry/analytics** of any kind — nothing leaves the device.
- **English-only** UI; no internationalization scaffolding in v1.
- No cloud accounts, sync, or sharing links (local-first only).
- No title cards / on-screen text overlays (deferred — §9).
- No built-in music/SFX library (bring-your-own audio).
- No frame-level drawing/VFX, no DSLR/tethered capture, no interval/burst capture (deferred).

### 1.3 Target user

A casual hobby animator (incl. families/kids) shooting on a phone/tablet, who wants good-looking
results without learning professional software.

## 2. Platforms & tech stack

- **Framework:** React + Vite + TypeScript.
- **PWA / offline:** `vite-plugin-pwa` (Workbox) — installable, full offline use, app manifest,
  standalone display. Build configured for a **GitHub Pages sub-path base URL**.
- **Styling/UI:** Tailwind CSS + Radix UI primitives; large tactile touch targets; light + dark.
- **State:** Zustand. **Routing:** TanStack Router (or React Router).
- **Camera:** `getUserMedia` + `MediaStream`; `ImageCapture`/`applyConstraints` for exposure/focus
  lock; canvas grab for frame capture.
- **Storage:** IndexedDB (`idb`/Dexie) for metadata; **OPFS** for large frame & audio blobs.
- **Video encode:** WebCodecs `VideoEncoder` (H.264) muxed with `mp4-muxer`; `webm-muxer`/VP9 fallback.
- **Audio:** Web Audio API mixing; `MediaRecorder` capture; `OfflineAudioContext` mixdown; AAC via
  WebCodecs `AudioEncoder` muxed into the MP4.
- **GIF:** `gifenc`. **Zip:** `fflate`.
- **Testing:** Vitest (unit) + Playwright (e2e, fake media stream).
- **Deployment:** static build to **GitHub Pages** via GitHub Actions.
- **Browser targets:** latest Chrome/Edge/Android Chrome and Safari/iOS 17+; feature-detect with
  clear messaging where a capability is missing.

## 3. Information architecture

- **Home / Project Library:** grid of saved projects (thumbnail, name, frame count, last edited);
  create, rename, duplicate, delete, import-from-file; empty-state onboarding.
- **New-project dialog:** name + **aspect-ratio choice (1:1 / 9:16 / 16:9)** + starting FPS.
- **Studio (per project):** Camera view, Timeline/film-strip, Onion-skin controls, Playback.
- **Audio mixer:** multi-track panel within Studio.
- **Export sheet:** format + options + progress.
- **Settings:** grid default, FPS default, theme, storage usage.

## 4. Feature requirements

### 4.1 Project management (local-first)

- Create / open / rename / duplicate / delete projects.
- **Aspect ratio chosen at creation** and locked thereafter — drives camera framing, onion skin, and
  export dimensions.
- **Auto-save always:** every change persists immediately (IndexedDB + OPFS); nothing lost on reload
  or crash. No manual "save" button.
- Storage-usage indicator and a way to free space.

### 4.2 Camera & capture

- Live camera preview, rear camera by default; camera switcher + resolution selection.
- Camera view masked/framed to the project aspect ratio.
- **Manual single-frame capture:** large, repositionable shutter button.
- **Import photos as frames:** add one or more gallery images into the timeline.
- **Grid overlay:** toggleable rule-of-thirds alignment grid on the live view.
- **Exposure & focus lock:** lock AE/AF so lighting/focus don't flicker between frames; clear
  locked/unlocked indicator. (Hidden gracefully where the device doesn't support the constraints.)

### 4.3 Capture-time review aids

- **Quick retake-last:** one-tap delete/retake of the most recent frame.
- **Press-hold flip-book review:** press and hold to rapidly scrub the last N frames and check motion
  before taking the next shot.

### 4.4 Onion skinning

- Toggle on/off; **configurable count of previous AND next frames** as semi-transparent overlays.
- **Opacity slider** and **color tint** (e.g. past = red, future = blue) to show direction.
- Renders over the live camera view and in the editor.

### 4.5 Timeline / frame editing

- Horizontal film-strip of thumbnails with current-position indicator.
- Reorder (drag), duplicate, delete frames; multi-select bulk delete.
- Scrub to any frame; jump to first/last. Frame count + estimated duration shown.

### 4.6 Playback & speed control

- Play / pause / loop preview.
- **Global FPS slider, default 12 fps, range 1–30**, re-timing the whole animation faster/slower with
  a live duration readout. Playback FPS matches export FPS.

### 4.7 Audio — full multi-track mixer

- Multiple tracks, each sourced by **mic recording** or **imported audio file**.
- Per-track **volume**, **mute**, **solo**; **master volume**.
- Position/trim clips on the timeline; waveform per track.
- Record while previewing so narration/SFX can be timed to the action.
- Final **mixdown** combined into the exported video.

### 4.8 Export

- **MP4** (H.264 + AAC, WebCodecs) at chosen FPS with the mixed audio — primary deliverable.
- **Animated GIF** (no audio) for quick sharing, with its own smaller size cap.
- **Frame sequence (zip)** of source images.
- **Project file (save/load):** export full editable project (frames + audio + settings) as one file
  and re-import it — the local-first substitute for backup/device transfer.
- **Quality controls:** **720p / 1080p** resolution presets (1080p default) plus a **quality
  (bitrate) slider**.
- Runs in a Web Worker with progress + cancel; output saved via File System Access API or download.

## 5. UX & design principles

- **Clean, friendly, all-ages** look: rounded, tactile, generous spacing; playful but not childish;
  light + dark themes.
- Mobile-first; one-handed shutter reach; minimal chrome while shooting.
- Progressive disclosure: shooting is dead-simple by default; mixer/onion/export reveal advanced
  options on demand.
- First-run onboarding: a 3-step "mount → capture → play" guide.
- Accessible (WCAG AA): keyboard operable on desktop, screen-reader labels, sufficient contrast.

## 6. Data model (local)

- **Project:** id, name, aspectRatio, createdAt, updatedAt, fps, settings (grid, onion config),
  thumbnailRef.
- **Frame:** id, projectId, order, blobRef (OPFS), width/height, source (capture|import).
- **AudioTrack:** id, projectId, name, blobRef, startTime, gain, muted, solo.
- **Settings (global):** default fps, default grid on/off, theme, last opened project.

## 7. Performance budget & technical risks

- **Target scale: up to ~300 frames per project.** Store blobs in OPFS (not memory); downscale
  thumbnails; virtualize the timeline; keep working memory bounded.
- **WebCodecs/AAC support varies (esp. iOS Safari):** feature-detect; offer VP9/WebM where H.264/AAC
  unavailable; optional `ffmpeg.wasm` mux fallback kept out of the default bundle.
- **iOS AE/AF-lock support inconsistent:** detect supported constraints; hide unsupported controls.
- **Encoding is CPU-heavy:** run encode/mux in a Web Worker; show progress; allow cancel.
- **GitHub Pages sub-path:** ensure Vite `base`, PWA scope, and asset URLs are path-correct.

## 8. Success metrics

- A new user captures 10 frames and plays them back within 2 minutes of first load.
- Export of a ~300-frame clip with one audio track completes on a mid-range 2024 phone in well under
  a minute.
- App is installable and fully functional offline.

## 9. Future / deferred

- Title cards and on-screen text overlays.
- Built-in royalty-free music/SFX library.
- Interval/time-lapse & burst capture; camera-shake (anti-bump) warning; hands-off/remote shutter.
- Optional cloud account + cross-device sync and shareable links.
- Per-frame hold/duration & timing curves; tethered/DSLR capture; in-app social sharing.

## 10. License

Open source under the **MIT License**.
