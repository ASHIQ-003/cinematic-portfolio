# Phase 14.2 — Cinematic Pacing & Shot-by-Shot Motion Direction Plan

**Branch:** `feat/phase-14-2-pacing-direction` (branched from stable `master` / `v1.0.0-rc1`)  
**Scope:** Adaptive reading-speed pacing + two playback modes (`Showreel` & `Full Experience`) + Finale `I` monogram loop. Zero Blender rerendering.

---

## 1. Adaptive Pacing Architecture (`src/lib/playbackTimeline.ts`)

Replaces uniform linear autoplay (`maxScroll / 136`) with a **chapter-specific adaptive timeline** that separates brisk transitions (`1.65×`) from calm reading holds (`0.85×`):

| Chapter | Range | `Showreel` (`~1m 50s`) | `Full Experience` (`~5m 04s`) | Behavior |
| --- | --- | ---: | ---: | --- |
| Hero | `0.000–0.032` | `5s` | `8s` | Opening holds `ASHIQ RAHMAN S.` + 1-click recruiter bar |
| About Me (6 Cycles chapters) | `0.032–0.205` | `20s` | `46s` | `~7.7s` per chapter in Full mode |
| Engineering Mind | `0.205–0.265` | `6s` | `9s` | Tight neural transition into projects |
| 7 Flagship Projects | `0.265–0.840` | `63s` (`9s` each) | `210s` (`30s` each) | `7.5s` per narrative beat × 4 beats; project name stays **pinned visible** |
| Education & Journey | `0.840–0.898` | `8s` | `19s` | Comfortable scan of timeline |
| Engineering Archive | `0.898–0.956` | Auto-pauses | Auto-pauses | User-controlled; pauses on entry & on case study open |
| Finale | `0.956–1.000` | `8s` | `12s` | Signature vermilion **`I`** monogram + contact CTAs |

*Honesty note:* Existing 3D WebGL model choreography lives in `src/components/cinematic/UnifiedProjectStage.tsx`. Any CSS `clip-path`/opacity transitions on HUD overlays are **UI transitions**, never claimed as physical 3D mesh morphs.

---

## 2. Per-Project Motion Direction Plan (Existing GLB Assets)

| # | Project | Primary Motion Language | Engineering Story Conveyed |
| --- | --- | --- | --- |
| 01 | **QueueFree Technologies** | Fluid tracking shot | Patient flow moving from QR check-in to prioritized consultation |
| 02 | **ParityX** | Precision dual-plane alignment | Semantic alignment and verification across document layers |
| 03 | **LoanTrack / LoanSure** | Optical scan sweep | OCR extraction mapped cleanly to structured duplicate-check evidence |
| 04 | **TurbofanGuard** | Damped mechanical cutaway | Rotating fan → axial stage separation → sensor/RUL analysis |
| 05 | **ReadLipsProject** | Temporal sequence cadence | Visual lip-frame progression through 3D CNN + BiLSTM + CTC |
| 06 | **FoodBiz AI** | Architectural reveal | Regulatory compliance decision-engine framing |
| 07 | **OrganBridge** | Corridor pulse arc | Urgent transport ETA & risk-scoring path |

---

## 3. Verification Checklist Before Merging to `master`
- [ ] Switch between `Showreel` and `Full` modes cleanly mid-session
- [ ] Confirm autoplay **auto-pauses** upon entering `06 ARCHIVE` and when opening any case study
- [ ] Confirm project name stays **continuously visible** across all 4 narrative beats
- [ ] Confirm manual scroll, reverse scroll, `Pause`, `Replay Intro`, and `Quick Explore` all work uninterrupted
- [ ] Confirm `tsc --noEmit`, `eslint .`, and `next build` pass with `0` errors
