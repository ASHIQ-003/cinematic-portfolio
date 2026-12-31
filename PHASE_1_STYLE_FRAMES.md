# PHASE_1_STYLE_FRAMES.md — Phase 1.1 Redesign

**Status:** Phase 1.1 Complete — **Awaiting User Visual Approval** before Phase 2 (Animatic) or Phase 3 (Technical Prototypes).  
**Isolated Preview Route:** `http://localhost:3000/style-frames`  
**Live Portfolio (`/`):** Untouched and unchanged.

---

## 1. Phase 1.1 Visual Prototypes Implemented

1. **Locked Hero Option B (Refined):** Centered portrait occluding full-bleed metallic silver-white `PORTFOLIO`, warm vermilion rim halo, accessible top navigation, `Explore ↓` CTA, and split lower editorial margins (`ASHIQ RAHMAN S.` / `Founder & CTO · QueueFree Technologies` / `HITS Chennai · 2024–2028`).
2. **ACT II — Engineering Mind (`#sf-mind`):** Real-time **Three.js 3D spatial neural network sculpture** (420 cortical manifold nodes + synaptic edge lines + vermilion signal hubs).
3. **Project 01 — QueueFree (`#sf-queuefree`):** **3D isometric hospital OPD floorplan** with QR Check-In, Live Queue, OPD Rooms `01–03`, and animated patient routing tokens *(Illustrative Simulation)*.
4. **Project 02 — ParityX (`#sf-parityx`):** **Angled spatial bilingual document planes** linked by curved semantic alignment splines and a flagged discrepancy node *(Illustrative)*.
5. **Project 03 — LoanTrack (`#sf-loantrack`):** **Exploded 3D isometric invoice disassembly** (Raw Invoice → OCR Bounding Regions → Purpose & Duplicate Hash Audit Gate) *(Illustrative)*.
6. **Project 04 — TurbofanGuard (`#sf-turbofan`):** **Three.js 3D rotating axial turbofan cutaway** (Fan, LPC, HPC, vermilion Combustor, HPT, LPT + shaft).
7. **Project 05 — ReadLipsProject (`#sf-readlips`):** **Animated facial & lip-landmark mesh** + live spatiotemporal feature activation bars *(Illustrative)*.
8. **Project 06 — OrganBridge (`#sf-organbridge`):** **3D topographic grid & elevated transport trajectory arc** with animated transit beacon *(Illustrative)*.
9. **Project 07 — FoodBiz AI (`#sf-foodbiz`):** **Spatial FSSAI regulatory decision tree** illuminating conditional licensing & compliance branches *(Illustrative)*.

---

## 2. Browser QA Results (`1920×1080` & `390×844`)

- **Console / WebGL Errors:** 0 across all 9 scenes on both `1920×1080` and `390×844`.
- **Network Requests:** 0 failed requests.
- **Horizontal Overflow:** 0px on both `1920×1080` and `390×844`.
- **Desktop (`1920×1080`):** All 9 scenes **PASS** cleanly.
- **Mobile (`390×844`) Polish Applied:** Fixed flex-height anchoring on `#sf-mind`, `#sf-queuefree`, and `#sf-turbofan` so bottom metadata sits cleanly at the base, and pulled the `Turbofan3DScene` camera back on narrow screens (`z: 6.2`) so the outer turbine ring never clips.
