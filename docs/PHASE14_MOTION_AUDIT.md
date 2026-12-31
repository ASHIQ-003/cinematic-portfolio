# Phase 14 — Timestamp Motion Audit & Approval Gate

**Branch:** `feat/phase-14-motion-lab` (branched from stable checkpoint `v1.0.0-rc1`, commit `917f264`)  
**Constraint:** Zero Blender rerendering. Existing production routes (`/`, `/cinematic`, `/production`) remain untouched until `/motion-lab` passes review.

---

## 1. Scene-by-Scene Motion Audit (Current `v1.0.0-rc1` vs. Phase 14 Choreography)

| Timestamp / Act | Current Weakness | Proposed Phase 14 Choreography | Implementation Method | Runtime Cost |
| --- | --- | --- | --- | --- |
| **`00:00–00:07` ACT I — Identity (`DOT → ! → I → ASHIQ → I → PORTFOLIO`)** | Strong glyph concept, but the `I` disappears after landing in `PORTFOLIO` instead of anchoring the rest of the film. | Establish the vermilion **`I`** as a persistent structural axis with anticipation/follow-through physics and a razor-sharp `I QUESTION. I ENGINEER. I BUILD.` philosophy lockup before Hero handoff. | GSAP/CSS transform springs (`transform` + `clip-path` only — GPU composited) | Negligible (`< 0.5 ms`) |
| **`00:07–00:30` ACT II — About Me (`01–06`, 720 Cycles frames)** | Six high-craft Cycles environments connected mainly by vertical seam pulses; Hero exit briefly fades through empty space. | Bind all 6 chapters to the same vermilion `I` axis with directional spline particle ribbons during transition breaths (zero occlusion over Ashiq's face or Builder text). | Layered `<canvas>` 2D spline flow field (no extra WebGL context) | Low (`~1–2 ms` on desktop) |
| **`00:30–00:36` ACT III — Engineering Mind** | Redundant intro card repeats capabilities already told in About Me, slowing momentum before projects. | **Condense into a 2.5s high-energy neural match-cut bridge:** the vertical `I` splits into branching synaptic pathways, snaps horizontally along a horizon pulse, and opens directly into the project showcase plane. | Procedural canvas spline bifurcation + CSS masked headline snap | Low (`~1.5 ms`) |
| **`00:36–01:36` ACT IV — 7 Project Showcases** | Similar camera-orbit + fade rhythm across consecutive projects. | **Distinct animation language per system:** `QueueFree` (fluid token routing), `ParityX` (dual-plane precision alignment), `LoanTrack` (optical scan sweep), `TurbofanGuard` (damped mechanical stage lock), `ReadLips` (temporal sequence cadence), `FoodBiz AI` (rule-gate cascade), `OrganBridge` (urgent trajectory arc). | Per-project cubic-bezier / spring easing curves + dedicated SVG/Canvas kinetic choreography | Low (`< 1 ms` per scene) |
| **`01:36–01:50` ACT V/VI — Archive & Journey** | Clean editorial presentation, but disconnected visually from the opening `I` motif. | Use subtle vermilion vertical spine alignment & staggered editorial reveals so the axis stays visibly alive down into the finale. | CSS `transform` + `opacity` | Negligible |
| **`01:50–01:59` ACT VII — Finale** | Ends cleanly with contact links, but lacks the memorable visual loop back to `00:00`. | **Monumental `I` Monogram Convergence:** every horizontal chapter rail and axis collapses symmetrically into the single glowing vermilion **`I`** beside `ASHIQ RAHMAN S.` — completing the loop begun at `DOT`. | Synchronized GPU-composited `scaleX`/`scaleY` & radial glow | Negligible (`< 0.5 ms`) |

---

## 2. Isolated Prototype (`/motion-lab`)
Review all 5 core improvements interactively at **`/motion-lab`** with:
- Smooth forward & reverse scrubbing (`0% → 100%`)
- Autonomous playback toggle (`Play Demo` / `Pause`)
- Live FPS & frame-time meter (visible in `/motion-lab` only)
- Direct scene jump pills (`01 I-IDENTITY`, `02 FLOW MORPH`, `03 NEURAL CUT`, `04 LANGUAGES`, `05 MONOGRAM`)
- `prefers-reduced-motion` support

---

## 3. Phase 14 Approval Gate (No Endless Redesign Loops)
Merge **only** the approved choreography elements from `feat/phase-14-motion-lab` into production when **all** pass:
1. Smooth **forward and reverse** scrubbing with zero visual jumps, clipping, or stale states.
2. **`>= 55 FPS`** steady compositor pacing on RTX 3050 desktop; graceful fallback on low-power / reduced-motion devices.
3. Unmistakable **`I` monogram continuity** linking Opening → Philosophy → Neural Cut → Projects → Finale.
4. Condensed `Engineering Mind` removes capability repetition and gets visitors into projects faster.
5. `typecheck`, `lint`, and `next build` pass with `0` errors and `0` warnings.
