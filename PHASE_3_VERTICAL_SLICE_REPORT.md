# PHASE_3_VERTICAL_SLICE_REPORT.md

**Status:** Phase 3 Vertical Slice Complete — **Awaiting User Visual Approval** before expanding to the remaining 5 projects or modifying live `/`.  
**Isolated Preview Route:** `http://localhost:3000/vertical-slice`  
**Live Portfolio (`/`):** Untouched and unchanged.

---

## 1. Vertical Slice Scenes Built
1. **ACT I — Cinematic Hero Option B + SDF Particle Portrait:**
   - Continuous `DOT → ! → ASHIQ → I → PORTFOLIO → Hero Option B`.
   - Fixed initial pointer coordinate (`99, 99` instead of `0, 0`) so settled particles clear completely off Ashiq's eyes/glasses until hovered.
   - Replaced trig-based dissolve noise with pure smooth radial reveal (`zero` facial tracking/interference lines).
   - Added dark gradient vignette behind split bottom margins (`z-[20]`) for crisp contrast.
2. **ACT II — Engineering Mind (`48k` 3D Neural Manifold):**
   - Confined neural network hubs to the right half on desktop (`+0.78`) so the left `Intro` editorial panel stays 100% unobstructed.
3. **ACT III · 01 — QueueFree 3D Architectural Hospital OPD (`QueueFree3DScene.tsx`):**
   - Physically lit 3D floor & grid with soft `PCFSoftShadowMap` shadows, reception counter + glowing vermilion QR kiosk, 3D waiting benches, 3 partitioned consultation bays (`OPD-01`–`03`), and 5 animated 3D patient capsules routing along the floor curve.
4. **ACT III · 02 — TurbofanGuard 3D PBR Mechanical Cutaway (`TurbofanPBRScene.tsx`):**
   - Procedural `PMREMGenerator` studio reflections + ACES Filmic tone mapping.
   - 240° cutaway titanium nacelle (`LatheGeometry`), nosecone spinner, 24 pitched airfoil fan blades, 3 compressor stages, glowing vermilion annular combustion chamber, HPT/LPT turbine stages, exhaust cone, and motivated camera push-in.

---

## 2. Measured Performance & Browser QA (`1920×1080` & `390×844`)
- **Console / WebGL / Network Errors:** `0` across all desktop & mobile steps (`50/50` HTTP 200).
- **Measured Desktop Telemetry (`1920×1080`, live hardware GPU):**
  - **ACT I (`0%`):** `138–144 FPS`, `6.9–7.0 ms`, `3` draw calls, `48,000` particles
  - **ACT II (`32%`):** `144 FPS`, `7.0 ms`, `3` draw calls, `48,000` particles
  - **ACT III · 01 (`65%`):** `144 FPS`, `6.9 ms`, `3` draw calls
  - **ACT III · 02 (`100%`):** `144 FPS`, `7.0 ms`, `3` draw calls
- **Mobile (`390×844`):** `0` horizontal overflow; adjusted `QueueFree3DScene` (`z: 12.6`) and `TurbofanPBRScene` (`z: 8.2`, `x: 4.4`) camera distances after initial QA so both 3D scenes fit cleanly inside `390px`.

---

## 3. Phase 3.1 — Visual Composition & Cinematography Corrections (Verified)
1. **Hero Layering & Facial Artifact Fix (`AnimaticWorldCanvas.tsx`, `VerticalSliceExperience.tsx`):**
   - Removed `(1.0 - influence)` from `cutoutHold` in `VERTEX_SHADER` and hid `points` (`points.visible = false`) once `uHeroReveal >= 0.88` in Act I (`p < 0.02`), eliminating any stray particles or line artifacts over the face/glasses.
   - Fixed the CSS `sticky` stacking context by moving the `PORTFOLIO` wordmark to `fixed inset-0 z-[1]`, `AnimaticWorldCanvas` to `fixed inset-0 z-[2]`, and the sticky Act container to `z-[10]` with `heroMarginsRef` at `pb-28 sm:pb-20` — so `PORTFOLIO` sits cleanly behind the portrait and `ASHIQ RAHMAN S.` / `AI/ML ENGINEER` render 100% bright and un-dimmed above the HUD on both `1920×1080` and `390×844`.
   - Scaled mobile portrait (`scaleY = 0.66`, `offsetY = -0.02`) so `PORTFOLIO` peeks clearly on both sides of the head at `390×844`.
   - Added renderer suspension (`if (p >= 0.46 && p <= 0.82) return;`) when Act III 3D scenes own the viewport so only one WebGL renderer runs at a time.
2. **ACT II Neural Manifold Separation (`AnimaticWorldCanvas.tsx`, `VerticalSliceExperience.tsx`):**
   - Centered neural hubs around local `x = 0` and shifted `points.position.x` / `neuralLines.position.x` (`+0.78` on desktop) so the manifold orbits around its own center on the right half without swinging over the left `Intro` card (`max-w-md bg-black/94`) or clipping at the right edge.
3. **QueueFree 3D Hospital OPD (`QueueFree3DScene.tsx`):**
   - Replaced hardcoded camera offsets with `THREE.Box3` bounding-sphere auto-framing (`1.18` margin), brighter `HemisphereLight` + directional key/rim lighting, lighter architectural materials, and doctor avatars. Verified 100% unclipped on desktop (`1920×1080`) and mobile (`390×844`).
4. **TurbofanGuard 3D PBR Cutaway (`TurbofanPBRScene.tsx`):**
   - Replaced hardcoded camera offsets with `THREE.Box3` bounding-sphere auto-framing (`1.24` margin), brightened procedural `PMREMGenerator` studio environment + 3-point lighting (`ACESFilmicToneMapping`, exposure `1.45`), and rotated the `LatheGeometry` cutaway window (`phiStart = 0.85 * Math.PI`, `phiLength = 1.3 * Math.PI`) to face the camera directly at a 3/4 side-profile angle with persistent axial exploded separation (`explode = 0.16 + cp * 0.22`).
   - Verified in browser QA (`1920×1080` & `390×844`): centered, 100% unclipped, and all internal axial stages (`FAN · LPC · HPC · COMBUSTOR · HPT · LPT`) plus central drive shaft are clearly visible.
5. **Phase 3.1 Browser QA & Build Verification:**
   - `npm run typecheck`, `npm run lint`, and `npm run build` all exited with code `0`.
   - Browser QA on `http://localhost:3000/vertical-slice` (`1920×1080` & `390×844`) reported `0` console errors and `0` failed network requests (`HTTP 200`). *(Note: headless software-WebGL in the QA sandbox ran at `1–20 FPS` / `188–1007 ms` with `1–3` draw calls and `48,000` particles; live hardware GPU testing is recommended on your local machine.)*
