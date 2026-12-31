# Phase 10.2 — Final Production Gate & Measurable Browser Thresholds

## 1. Production Specification
- **Duration:** `30.0s`
- **Native Cadence:** `24 FPS` (`720` unique frames: `frame_0000.png` → `frame_0719.png`)
- **Render Engine:** Blender 5.3.1 **Cycles OPTIX** (RTX 3050 GPU), `24 samples`, **adaptive sampling** (`threshold 0.025`), **OPTIX denoising**, `AgX - Medium High Contrast`
- **Resumability:** `--skip-existing` skips already-rendered PNGs so interrupted sessions resume from the exact next frame.
- **Ghosting Removal:** Once all 720 native 24 FPS frames are rendered, `AboutMindSequence` switches to **exact nearest-frame drawing (`globalAlpha = 1.0`)** — zero artificial cross-frame alpha ghosting.

## 2. Measurable Browser Acceptance Thresholds
| Metric | Acceptance Threshold | How Measured |
| --- | --- | --- |
| **Scroll Scrub Responsiveness** | `>= 55 FPS` compositor pacing on RTX 3050 desktop (`<= 18 ms` frame time) | DevTools Performance / FPS readout |
| **Unique Source Frame Density** | `24 unique frames/sec` (`720` total over `30.0s`) | Frame counter `FRAME XXXX/0720` |
| **Decoded Bitmap RAM Cap** | `<= 120 MB` peak (`1920×1080×4 ≈ 8.29 MB/frame` → **`max 12` decoded frames cached via LRU sliding window ≈ `99.5 MB`**) | Chrome Task Manager / Heap |
| **Initial First-Paint Payload** | `<= 1.5 MB` before first interactive frame (progressive chunk preloading) | Network tab |
| **Console & WebGL Errors** | **`0`** errors, **`0`** failed HTTP (`>= 400`) requests | Browser console & network |
| **Portrait Framing** | **0%** hair/head clipping at top across frames `000–119` | Visual frame inspection |
| **Reduced-Motion Parity** | Instant jump to representative static frame per chapter under `prefers-reduced-motion: reduce` | OS/DevTools emulation |
| **Typography Contrast** | `>= 4.5:1` body text contrast against dark scrim on all 6 chapters | Accessibility check |

## 3. Final Approval Gate (Before Promoting `/about-lab` → `/cinematic` → `/`)
1. Complete 3-frame `1920×1080` RTX 3050 benchmark and verify exact ETA.
2. Render representative motion segment and confirm zero temporal flickering / zero hair clipping / zero peach emission blowout.
3. Run full 720-frame resumable Cycles render + convert to optimized WebP/MP4.
4. Wire native 24 FPS sliding-window player (no ghosting) into `/about-lab`.
5. User watches uninterrupted recording and signs off before integrating into `/cinematic` or touching `/production` or live `/`.

## 4. Render Completion Report Specification
Upon completion of all 720 frames (`frame_0000.png` → `frame_0719.png`), report:
1. **Frame Completeness:** Verified count (`720/720`), missing/corrupted frame check (`0` gaps).
2. **Actual Render Timing:** Total elapsed wall time, min/avg/max seconds per frame by chapter.
3. **Storage & Payload Footprint:** Lossless PNG total size (`blender/renders/phase10_2_master/`), optimized WebP total size (`public/about-seq/`), and average KB/frame.
4. **Editable Sources Check:** Confirmed presence of `p10_2_01_human.blend` … `p10_2_06_vision.blend`.
5. **Visual Spot-Check:** Inspected hero frame from each of the 6 chapters (confirming `0%` hair clipping, saturated `#FF3B1D` vermilion, zero temporal noise/flicker).
6. **Playback Verification:** Native 24 FPS exact-frame rendering (`globalAlpha = 1.0`, zero ghosting) with LRU cache capped at `12` decoded 1080p frames (`~99.5 MB`).
