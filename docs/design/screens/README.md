# Exported Screen Designs

Self-contained HTML mockups for all 13 screens, exported from Stitch
(project `12285976542859331144`). Each file is a standalone page using
**Tailwind via CDN** plus Google Fonts — open any of them directly in a
browser, or feed them to a coding agent as the visual/structural reference
when building the real React components.

These are **design references, not production code**: they use the Tailwind
CDN, inline markup, and placeholder data. Treat them as the source of truth
for layout, spacing, component structure, colour usage, and copy — then
re-implement in the app's actual stack (React + Vite + Tailwind, per the PRD).

## Design system

- **Primary:** coral orange `#FF6B47` · **Secondary:** amber `#FFAA2B`
- **Headline font:** Rubik · **Body font:** Nunito Sans
- **Roundness:** 12px · light + dark modes
- Full spec: [../screens.md](../screens.md) and Stitch design system `assets/14436035976671482123`

## Files

| File | Screen | Spec |
|------|--------|------|
| [01-splash.html](01-splash.html) | Splash / PWA load | screens.md §1 |
| [02-onboarding-step-1.html](02-onboarding-step-1.html) | Onboarding — Mount device | §2 |
| [03-onboarding-step-2.html](03-onboarding-step-2.html) | Onboarding — Capture frames | §3 |
| [04-onboarding-step-3.html](04-onboarding-step-3.html) | Onboarding — Play & export | §4 |
| [05-home-empty.html](05-home-empty.html) | Home — Empty state | §5 |
| [06-home-populated.html](06-home-populated.html) | Home — Populated | §6 |
| [07-new-project-dialog.html](07-new-project-dialog.html) | New project dialog (bottom sheet) | §7 |
| [08-studio-capture.html](08-studio-capture.html) | Studio — Capture mode | §8 |
| [09-studio-playback.html](09-studio-playback.html) | Studio — Playback mode | §9 |
| [10-audio-mixer.html](10-audio-mixer.html) | Audio mixer (bottom sheet) | §10 |
| [11-export-sheet.html](11-export-sheet.html) | Export sheet (bottom sheet) | §11 |
| [12-settings.html](12-settings.html) | Settings | §12 |
| [13-storage-warning.html](13-storage-warning.html) | Storage warning (modal) | §13 |

## Assets & external dependencies

- **Images are localized.** All generated illustrations, thumbnails, and
  background images (17 files) were downloaded into [assets/](assets/) and the
  HTML rewritten to reference them locally — the original Stitch CDN URLs were
  signed and would have expired. The export renders offline.
- **Still loaded from public CDNs** (stable, not expiring): Tailwind
  (`cdn.tailwindcss.com`), Google Fonts (Rubik / Nunito Sans / Public Sans /
  Material Symbols). One `placehold.co` placeholder remains by design.

## Notes

- Some files carry a generic internal `<title>` (e.g. "Studio") chosen by the
  generator — the filename and the table above are authoritative, not the `<title>`.
- The narrative spec for each screen (purpose, navigation in/out, states) lives
  in [../screens.md](../screens.md).
