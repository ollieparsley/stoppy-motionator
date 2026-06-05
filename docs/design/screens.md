# Stoppy Motionator — Screen Inventory

## Stitch References

| Resource | ID |
|---|---|
| **Project** | `projects/12285976542859331144` |
| **Design system** | `assets/14436035976671482123` |

**Design system tokens:**
- Primary: `#FF6B47` (coral orange) · Secondary: `#FFAA2B` (amber)
- Headline font: Rubik · Body font: Nunito Sans
- Roundness: 12px · Color variant: Vibrant
- Modes: Light + dark

---

## Design System Notes

- **Tone:** Clean, friendly, all-ages — rounded, tactile, generous spacing. Playful but not childish.
- **Themes:** Light + dark mode required on every screen.
- **Mobile-first:** Phone/tablet primary. One-handed reachable CTAs. Thumb zones respected.
- **Accessibility:** WCAG AA contrast minimum. Screen-reader labels on all interactive elements.
- **Typography:** Rounded/friendly sans-serif. Large touch targets (min 44dp).
- **Components:** Pill buttons, rounded-xl cards, bottom sheets, modals, sliders.

---

## Navigation Model

- **Splash** → Onboarding (first run) or Home (returning user)
- **Onboarding** is a linear 3-step flow; completion drops to Home
- **Home** is the persistent root; Settings accessible from its header icon
- **New Project Dialog** is a bottom sheet launched from Home's FAB or empty-state CTA; on confirm it pushes into Studio
- **Studio** is the core hub. Capture mode and Playback mode are peer toggle-states within the same route — not separate screens. A persistent toolbar row at the top provides the Capture/Playback toggle, back-to-Home, Audio, and Export actions.
- **Audio Mixer** and **Export Sheet** are half-height bottom sheets that slide up over Studio without destroying its state
- **Storage Warning** is a modal that can interrupt from Home or Studio
- No persistent bottom tab bar. Navigation chrome is contextual per screen.

---

## Screens

### Screen 1 — Splash / PWA Load

**Stitch:** `projects/12285976542859331144/screens/8272fc99bcfd40aaac7e17cfe9248862`

**Purpose:** Shown on cold start while the app bootstraps IndexedDB, checks for existing projects, and determines first-run vs returning state.

**Navigates from:** App launch (cold start or PWA icon tap)
**Navigates to:** Onboarding Step 1 (first-run, no stored projects) or Home (returning user with projects)
**Chrome:** Full-screen, no navigation controls

**UI elements:**
- Centred app logo / wordmark ("Stoppy Motionator") with a subtle animated loop (e.g., frame-counting digits ticking)
- Thin linear progress bar or pulsing indicator below logo
- Small "Offline ready" badge fades in once service worker confirms cache is warm
- Background: brand colour fill (not plain white — establishes tone immediately)

**States:**
- Loading (brief, ~0.5–1s on return visits)
- If PWA update available: brief "Updated to v1.x" toast before transition

---

### Screen 2 — Onboarding Step 1: Mount Your Device

**Stitch:** `projects/12285976542859331144/screens/3cd2b772f631492c803063b816bfe247`

**Purpose:** First of three onboarding steps. Explains the physical setup — propping the phone/tablet above the scene before shooting.

**Navigates from:** Splash (first run only; never shown again after completion)
**Navigates to:** Onboarding Step 2 (Next button), Home (Skip link — skips entire onboarding)
**Chrome:** No back button on step 1. Skip text-link top-right. Step progress dots (1 of 3) centred at bottom.

**UI elements:**
- Large illustration (top ~60% of screen): phone/tablet propped on a stand aimed down at a clay scene
- Headline: "Set the stage" (large, friendly)
- Sub-copy (2 lines max): "Mount your phone above your scene so it doesn't move between shots."
- Progress dots: 3 dots, first filled
- Primary CTA button: "Next" (full-width, pill, bottom of screen above safe area)
- Secondary: "Skip" text link top-right

**States:** Single static state; illustration should feel warm and approachable, not technical.

---

### Screen 3 — Onboarding Step 2: Capture Frames

**Stitch:** `projects/12285976542859331144/screens/aabadc63ba8d451f9eb4c6f3154d8ae7`

**Purpose:** Explains the core capture loop — tap to grab a frame, use onion skinning to align the next position.

**Navigates from:** Onboarding Step 1 (Next)
**Navigates to:** Onboarding Step 3 (Next), Onboarding Step 1 (Back)
**Chrome:** Back chevron top-left. Skip top-right. Progress dots (2 of 3).

**UI elements:**
- Illustration: hand tapping a large circular shutter button; ghost/onion-skin overlay visible in background showing previous frame position
- Headline: "Tap to capture"
- Sub-copy: "Each tap freezes a frame. Use the ghost overlay to line up your next move."
- Progress dots: 3 dots, second filled
- "Next" primary CTA, "Back" ghost/text secondary button, "Skip" top-right link

---

### Screen 4 — Onboarding Step 3: Play & Export

**Stitch:** `projects/12285976542859331144/screens/7a4d7d49029e4b808904ae13cc1528ee`

**Purpose:** Completes onboarding by previewing what users can do once frames are captured — playback and export.

**Navigates from:** Onboarding Step 2 (Next)
**Navigates to:** Home (Get Started CTA or Skip)
**Chrome:** Back chevron top-left. Progress dots (3 of 3). No Skip — user is at the end.

**UI elements:**
- Illustration: phone showing a looping animation playback with a share/export icon prominent
- Headline: "Bring it to life"
- Sub-copy: "Hit play to watch your animation. Export as MP4 or GIF to share it anywhere."
- Progress dots: 3 filled
- "Get Started" primary CTA (full-width pill)
- "Back" ghost button

---

### Screen 5 — Home / Project Library — Empty State

**Stitch:** `projects/12285976542859331144/screens/7006e69da8fb449090dc1ef3de1490aa`

**Purpose:** Root screen when the user has no saved projects yet. Primary goal is to get them into their first project immediately.

**Navigates from:** Onboarding completion, Splash (returning user, no projects found)
**Navigates to:** New Project Dialog (Create CTA), Settings (header icon)
**Chrome:** App name or small logo in header left, Settings gear icon header right. No back button (this is root).

**UI elements:**
- Header: app wordmark left, settings icon right
- Centred empty-state illustration (e.g., bare clapperboard or blank film strip)
- Headline: "No projects yet"
- Sub-copy: "Start your first stop-motion animation."
- Large primary CTA button: "Create project" (centred, pill shape)
- Storage indicator (subtle, footer): "X MB used of Y MB available"

---

### Screen 6 — Home / Project Library — Populated State

**Stitch:** `projects/12285976542859331144/screens/2495da4c05ca4451b984a69cf1838d4d`

**Purpose:** The returning user's home base. Browse, manage, and re-enter projects.

**Navigates from:** Onboarding completion, Splash (returning), back gesture from Studio
**Navigates to:** Studio — Capture (tap project card), New Project Dialog (FAB "+"), Settings (header icon), Storage Warning (auto-triggered)
**Chrome:** Header with app wordmark + Settings icon. Floating Action Button ("+") bottom-right, in thumb-reachable zone.

**UI elements:**
- Header: app wordmark left, settings icon right
- Project grid: 2-column card grid, each card shows:
  - Thumbnail (last-captured frame, aspect-ratio cropped)
  - Project name (truncated 1 line)
  - Frame count badge (e.g., "42 frames")
  - Last edited relative date (e.g., "2 days ago")
  - Overflow "⋯" menu icon (top-right of card) → inline menu: Rename, Duplicate, Export, Delete
- FAB "+" bottom-right for new project
- Storage usage bar — subtle strip at very bottom of screen (not a banner, shouldn't compete)
- Pull-to-refresh gesture supported (re-reads OPFS)

**States:**
- Card loading skeleton (while thumbnails hydrate from OPFS)
- Delete confirmation: inline destructive confirm on card (not a full modal)
- Rename: inline text field on card replaces the name label

---

### Screen 7 — New Project Dialog

**Stitch:** `projects/12285976542859331144/screens/cfa8843564244e27a3e856f01f17390c`

**Purpose:** Collect the three locked-at-creation settings before opening Studio.

**Navigates from:** Home FAB or empty-state CTA
**Navigates to:** Studio — Capture (Create), Home (Cancel / swipe-down dismiss)
**Chrome:** Bottom sheet (slides up over Home). Drag handle at top of sheet. No full-screen nav.

**UI elements:**
- Sheet drag handle (top centre)
- Title: "New project"
- **Name field:** text input, placeholder "My animation", auto-focused, character limit ~40
- **Aspect ratio picker:** 3 visual chips side-by-side showing the actual rectangle shape labelled 1:1 / 9:16 / 16:9 — selected chip fills with primary colour
- **FPS default:** labelled slider (1–30, default 12) with live "X fps = ~Xs per 12 frames" readout below
- "Create" primary button (full-width, pill, disabled until name non-empty)
- "Cancel" ghost/text button or sheet is swipe-dismissible
- Validation: name field shows inline error if empty on Create tap

---

### Screen 8 — Studio — Capture Mode

**Stitch:** `projects/12285976542859331144/screens/484594921286455a9926078f6ff37e04`

**Purpose:** The primary shooting screen. The user spends most of their time here. Full attention on the scene; controls minimal and reachable with one hand.

**Navigates from:** Home (tap project card or immediately after New Project Dialog confirm)
**Navigates to:** Studio — Playback (toggle in toolbar), Audio Mixer (bottom sheet via audio icon), Export Sheet (bottom sheet via export icon), Home (back chevron in toolbar), Storage Warning (auto-modal if space low)
**Chrome:** Slim toolbar row at top (back, project name, capture/playback toggle, audio icon, export icon). No bottom nav bar. Shutter in thumb zone at bottom-centre.

**UI elements:**
- **Camera preview:** full-bleed, masked/letterboxed to project aspect ratio. Black bars fill outside the aspect ratio crop.
- **Onion skin overlay:** semi-transparent ghost of previous frame(s) rendered over live preview. Colour-tinted (e.g., red/blue for past/future). Visible when enabled.
- **Shutter button:** large (56–64dp) circular button, bottom-centre, easily thumb-reachable. Tap = capture frame.
- **Quick-retake button:** small icon button immediately adjacent to shutter (left or right). One tap deletes last frame and re-arms for retake.
- **Film-strip row:** horizontally scrollable thumbnail strip, docked at bottom above shutter. Shows all captured frames in order; current-position indicator. Tap a thumbnail to jump to that frame. Long-press to enter multi-select/delete.
- **Top toolbar (left→right):** ← back | Project name (truncated) | [Capture · Playback] toggle pill | audio icon | export icon
- **Overlay controls (top-right corner of preview):** grid toggle icon, AE/AF lock icon, camera flip icon — small, semi-transparent, non-intrusive
- **Frame counter:** small label above film-strip (e.g., "Frame 7 of 24")

**States:**
- No frames yet: shutter enabled, film-strip shows empty placeholder, quick-retake disabled
- AE/AF locked: lock icon highlighted; badge "AE/AF locked" briefly shown
- Grid overlay on: rule-of-thirds lines drawn over preview
- Press-and-hold film-strip: flip-book review (rapid scrub last N frames)

---

### Screen 9 — Studio — Playback Mode

**Stitch:** `projects/12285976542859331144/screens/bef1d45309454fd4a6ef63ba8037e724`

**Purpose:** Review the animation in motion, adjust timing (FPS), and decide to export or keep shooting.

**Navigates from:** Studio — Capture (toggle in toolbar)
**Navigates to:** Studio — Capture (toggle back), Export Sheet (export icon), Audio Mixer (audio icon)
**Chrome:** Same slim top toolbar as Capture mode; toggle shows "Playback" selected. No film-strip at bottom — replaced by playback controls.

**UI elements:**
- **Preview canvas:** full-bleed animation playback area (same aspect-ratio crop as capture)
- **Playback controls row** (bottom, thumb zone): first frame | step back | play/pause | step forward | last frame | loop toggle
- **FPS slider:** labelled "Speed", range 1–30, default is project FPS. Live readout: "12 fps · 2.0s". Dragging updates playback immediately.
- **Frame counter + duration:** above controls, e.g., "Frame 8 / 24 · 2.0 sec"
- **Scrub bar:** thin horizontal bar above controls; drag to jump to any frame; current position indicator moves with playback
- Top toolbar same as Capture: ← back | Project name | [Capture · **Playback**] | audio | export

**States:**
- Playing: play button shows pause icon; scrub bar animates
- Paused on first/last frame: step-back / step-forward buttons disabled respectively
- No frames: entire playback area shows "No frames yet" empty state with CTA to switch to Capture

---

### Screen 10 — Audio Mixer Panel

**Stitch:** `projects/12285976542859331144/screens/527283ded0d845f18613da9ced15c529`

**Purpose:** Manage multiple audio tracks — mic recordings or imported files — layered over the animation. Launched as a bottom sheet over Studio so the user retains context.

**Navigates from:** Studio — Capture or Playback (audio icon in toolbar → slides up as bottom sheet)
**Navigates to:** Returns to Studio on dismiss (swipe down or close button). May trigger system file picker (import audio) or mic permission prompt.
**Chrome:** Bottom sheet, ~60–75% screen height, drag handle top. Not full-screen. Studio dimmed behind.

**UI elements:**
- Sheet drag handle + "Audio" title + close button
- **Track list** (scrollable if many tracks): each track row contains:
  - Track name (editable on tap)
  - Waveform visualisation (simplified, read-only in this view)
  - Volume slider (0–100%)
  - Mute toggle icon
  - Solo toggle icon
  - Delete track icon (far right)
- **"+ Add Track" row** at bottom of list: two options — "Record with mic" and "Import audio file"
- **Master volume slider** pinned above add-track row
- **"Record while previewing" toggle:** when on, tapping play records mic while animation plays — for timing narration to action
- **Record state** (when mic recording active): pulsing red dot + live waveform + Stop button replaces add-track row

**States:**
- No tracks: empty state illustration + "Add your first track" prompt
- Track recording: sheet locks dismiss; red recording indicator prominent
- Track playing solo: other tracks visually dimmed

---

### Screen 11 — Export Sheet

**Stitch:** `projects/12285976542859331144/screens/e205fe6ef8b94894aef876423e737829`

**Purpose:** Configure and trigger video/GIF/zip export. Runs in a Web Worker so the sheet shows progress without blocking UI.

**Navigates from:** Studio — Capture or Playback (export icon in toolbar → slides up as bottom sheet)
**Navigates to:** Returns to Studio (Cancel or done), system share sheet / file-save dialog (on export complete)
**Chrome:** Bottom sheet, ~70% height, drag handle. Not dismissible while export is running.

**UI elements:**
- Sheet drag handle + "Export" title + close button (disabled during active export)
- **Format selector tabs:** MP4 (default) | GIF | Frame ZIP | Project File
- **MP4 options** (shown when MP4 tab active):
  - Resolution chips: 720p / 1080p (default)
  - Bitrate slider with preset labels (Low / Medium / High)
  - "Include audio" toggle (enabled if audio tracks exist)
- **GIF options** (when GIF tab active): resolution chips, frame-skip option (every 1st/2nd/3rd frame for file size)
- **Frame ZIP / Project File tabs:** minimal options, description and estimated file size only
- **Estimated file size** label (updates live as options change)
- **Export button** (full-width, primary, disabled mid-export)
- **Progress state:** Export button replaced by progress bar (0–100%) + "Cancel" ghost button
- **Complete state:** "Open" and "Share" action buttons; done checkmark; file size confirmation

**States:**
- Idle/configuring: options visible, Export CTA enabled
- Exporting: options hidden/greyed, progress bar prominent, cancel available
- Complete: success state with share/save actions
- Error: inline error message with retry CTA

---

### Screen 12 — Settings

**Stitch:** `projects/12285976542859331144/screens/3a1a94f32786495b9f59662ecc0035f8`

**Purpose:** Global app defaults and housekeeping. Accessed from Home only — deliberately unavailable from within Studio to avoid disrupting a shooting session.

**Navigates from:** Home header settings icon
**Navigates to:** Home (back chevron); system confirmation dialog for "Clear data"
**Chrome:** Standard push navigation screen with back chevron top-left. Title "Settings" in header. No FAB.

**UI elements:**
- **Defaults section:**
  - Default FPS stepper (1–30, default 12)
  - Grid overlay on/off toggle
- **Appearance section:**
  - Theme: segmented control — Light / Dark / System
- **Storage section:**
  - Storage bar: visual fill showing MB used / total available
  - Per-project breakdown list (project name + size)
  - "Clear all data" destructive button → triggers confirmation dialog: "Delete all projects and frames? This cannot be undone."
- **About section:**
  - App version string
  - "View on GitHub" link
  - Offline status indicator (green dot if service worker active)

---

### Screen 13 — Storage Warning Modal

**Stitch:** `projects/12285976542859331144/screens/9afe181e762545d6b829e058fbbdbfbc`

**Purpose:** Non-blocking alert that the device is running low on storage. Surfaces automatically without destroying current screen state.

**Navigates from:** Auto-triggered from Home or Studio when OPFS/IndexedDB free space drops below threshold
**Navigates to:** Settings (Manage Storage CTA, scrolled to Storage section), or dismisses back to the originating screen
**Chrome:** Modal overlay (not a bottom sheet — needs to interrupt clearly). Scrim behind. Cannot be dismissed by tapping the scrim.

**UI elements:**
- Warning icon (amber — not red; this is a heads-up, not an error)
- Headline: "Running low on space"
- Body: "You have X MB remaining. Delete old projects to free up space."
- Mini storage bar showing used / available split
- "Manage Storage" primary CTA → navigates to Settings, Storage section
- "Dismiss" ghost button — closes modal, suppresses re-trigger for the current session
