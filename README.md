# 🎬 Stoppy Motionator

A **mobile-first, local-first Progressive Web App for casual hobbyist
stop-motion animation** — live camera capture, onion skinning, multi-track
audio, and in-browser video export. No account, no server, nothing leaves your
device.

> "Stoppy Motionator" is the working name; branding is TBD.

📄 **[Product Requirements Document](docs/prds/stoppy-motionator.md)** ·
🎨 **[Screen designs](docs/design/screens.md)**

## Features

- 📷 **Capture** — live camera preview masked to your chosen aspect ratio
  (1:1 / 9:16 / 16:9), a big repositionable shutter, photo import, rule-of-thirds
  grid, and exposure/focus lock where the device supports it.
- 👻 **Onion skinning** — configurable previous/next ghost frames with opacity
  and red/blue direction tinting, drawn over the live view.
- 🎞️ **Timeline** — scrollable film-strip, reorder, duplicate, delete and
  multi-select bulk delete, retake-last.
- ▶️ **Playback** — play/pause/loop, step controls, scrub bar, and a global
  1–30 fps speed slider with a live duration readout.
- 🎚️ **Audio mixer** — multiple tracks with per-track volume, mute and solo,
  plus a master volume.
- 📦 **Export** — MP4/WebM video (canvas + `MediaRecorder`), animated **GIF**
  (built-in dependency-free encoder), a **frame-sequence ZIP**, and a
  re-importable **project file** — all generated on-device with progress.
- 💾 **Local-first** — projects persist automatically to IndexedDB; nothing is
  lost on reload. Installable and fully offline-capable PWA.
- 🌓 Light + dark themes, large tactile touch targets, WCAG-AA-minded labels.

## Tech stack

| Area      | Choice                                                       |
| --------- | ------------------------------------------------------------ |
| Framework | React + Vite + TypeScript                                    |
| Styling   | Tailwind CSS (design tokens from the Stitch design system)   |
| State     | Zustand                                                      |
| Routing   | React Router                                                 |
| Storage   | IndexedDB (metadata + blobs) behind a swappable repository   |
| PWA       | `vite-plugin-pwa` (Workbox) — installable, offline, manifest |
| Testing   | Vitest + Testing Library (unit) · Playwright (e2e)           |

The codebase deliberately separates **pure logic** (`src/lib`) from
**browser-bound** code (camera, export) so the bulk of behaviour is unit-tested
without a real browser.

## Getting started

```bash
npm install
npm run dev        # start the dev server
```

### Useful scripts

| Script                  | What it does                          |
| ----------------------- | ------------------------------------- |
| `npm run dev`           | Vite dev server                       |
| `npm run build`         | Type-check + production build         |
| `npm run preview`       | Preview the production build          |
| `npm test`              | Run unit tests once                   |
| `npm run test:coverage` | Unit tests with coverage (≥ 80% gate) |
| `npm run test:e2e`      | Playwright end-to-end tests           |
| `npm run lint`          | ESLint                                |
| `npm run format`        | Prettier (write)                      |

## Architecture

```
src/
  lib/            Pure, framework-free logic (timing, onion, export, zip, gif,
                  crop, formatting) + the storage layer (IndexedDB + memory).
  store/          Zustand stores: settings, projects, studio.
  features/       Browser-bound hooks/modules: camera, export, playback.
  components/     Reusable UI primitives + composite components.
  screens/        One module per screen from the design spec.
```

- **Repository pattern** — `src/lib/storage/repository.ts` exposes a single
  data-access API backed by either IndexedDB (production) or an in-memory store
  (tests / unsupported environments), chosen by feature detection.
- **Auto-save** — every mutating action persists immediately; there is no
  manual save.
- **Feature detection** — camera, `MediaRecorder`, and storage APIs all degrade
  gracefully with clear messaging when unavailable.

## Testing

- **Unit/component:** Vitest + Testing Library in jsdom, with a coverage gate of
  **80%** across lines, branches, functions and statements.
- **End-to-end:** Playwright drives the built app on a mobile viewport using a
  fake media stream, covering onboarding, project creation, capture, playback,
  the audio/export sheets, persistence across reload, and theming.

## Deployment

The CI workflow (`.github/workflows/ci.yml`) runs lint, unit tests, the build
and Playwright e2e on every push and PR. Its final **`deploy` stage publishes to
GitHub Pages only for release tags** — push a `v*` tag (e.g. `v1.0.0`) and, once
the quality/build/e2e jobs pass, the tested build is deployed:

```bash
git tag v1.0.0
git push origin v1.0.0
```

The Vite `base` defaults to the repository sub-path (`/stoppy-motionator/`) and
can be overridden with the `VITE_BASE` environment variable for a custom domain.
Pages must be set to the **GitHub Actions** source once in the repo settings.

## Privacy

There is **no telemetry of any kind**. All data — frames, audio and settings —
stays in your browser's local storage. Exports are generated on-device.

## License

[MIT](LICENSE) © 2026 Ollie Parsley
