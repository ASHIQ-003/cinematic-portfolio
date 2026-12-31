# STORYBOARD.md — Visual Style Frames & Scene Specs

---

## ACT I — IDENTITY (Opening Continuous Shot + Hero)
**Style Frame (Desktop `1440×900` / `1920×1080`):**
```text
+-----------------------------------------------------------------------+
|  ASHIQ RAHMAN                   HOME   ABOUT   MIND   WORK   LAB  ... |
|                                                                       |
|      [ P  O  R  T  F  (portrait occludes O L)  I  O ]  <- Vermilion   |
|                        \   (Ashiq Studio)   /           Background    |
|                         \   Cutout z=+0.5  /                          |
|  Hello, I'm                                                           |
|  ASHIQ                                                                |
|  RAHMAN S.              (Clean Suit / Fade)                           |
|  FOUNDER & CTO · AI/ML ENGINEER                                       |
|  [ Explore Work -> ]  [ Contact ]                                  v  |
+-----------------------------------------------------------------------+
```
- **Camera:** `FOV 38`, `pos: (0, 0, 2.75)`, subtle damped pointer tilt (`±0.03 rad`).
- **Lighting:** Soft warm-vermilion radial halo behind `PORTFOLIO`; crisp natural studio lighting on portrait; zero white cutout outline.
- **Geometry:** Persistent 65k particle buffer (`target0 = Portrait`) + aligned opaque `portrait-cutout.png` plane with **SDF luminance-thresholded dissolve shader** (no linear crossfade).
- **Mobile (`390×844`):** `PORTFOLIO` scaled cleanly at `top: 12%`; portrait centered below (`scale: 0.85`); `ASHIQ RAHMAN S.` stacked cleanly at bottom with `0px` overlap.

---

## ACT II — THE ENGINEERING MIND (`Intro` + `Neural Particle Morph`)
**Style Frame:**
```text
+-----------------------------------------------------------------------+
|  [ACT II // THE ENGINEERING MIND]                                     |
|                                                                       |
|  Intro                      |  *---*---*   (65k Particles morphed     |
|  "I build intelligent       |   \ / \ / \   into 3D Neural Network &  |
|   systems that solve        |    *---*---*  Data Pipeline Topology)   |
|   meaningful real-world     |   / \ / \ /                             |
|   problems..."              |  *---*---*   [Interactive Hover Pulse]  |
|                                                                       |
|  [ THE STACK : Python | PyTorch | Next.js | FastAPI | Three.js ... ]  |
+-----------------------------------------------------------------------+
```
- **Transition from Act I:** As user scrolls (`progress 0.12 → 0.25`), portrait particles **stream into a curl-noise river** and **re-converge into `target1` (3D Neural Graph & Pipeline Nodes)** — zero abrupt cut!
- **Camera:** Dollies smoothly right/inward (`x: 0 → 0.35`, `z: 2.75 → 3.1`) so the 3D neural graph frames the right half while `Intro` copy illuminates word-by-word on the left.
- **Mobile:** Neural graph sits cleanly behind/above `Intro` with reduced node count and gentle drift.

---

## ACT III — FROM PROBLEM TO SYSTEM (7 Interactive Engineering Demonstrations)
**Style Frame:**
```text
+-----------------------------------------------------------------------+
|  [ACT III // 01 / 07 · QUEUEFREE TECHNOLOGIES]                        |
|                                                                       |
|  +-----------------------------------+   QUEUEFREE Technologies       |
|  | [LIVE QUEUE SIMULATION]           |   Digital OPD & patient flow   |
|  |  Walk-in -> [A-15] -> Consult     |   infrastructure for Indian    |
|  |  (Animated patient dots routing)  |   clinics & hospitals.         |
|  +-----------------------------------+   [ Visit queuefreehealth.com ]|
+-----------------------------------------------------------------------+
```
Each of the 7 projects has a **live procedural simulation** (not a static image):
1. **QueueFree:** Animated patient arrival → token queue → doctor routing simulation.
2. **ParityX:** Bilingual source/target sentence collision → semantic alignment beams → highlighted discrepancy.
3. **LoanTrack:** Invoice document disassembling into OCR bounding boxes → purpose check → duplicate gate.
4. **TurbofanGuard:** 3D/layered axial turbine with live sensor stream waveforms & NASA C-MAPSS RUL uncertainty band.
5. **ReadLipsProject:** Animated mouth-landmark mesh → temporal feature strip → sequential character decode.
6. **OrganBridge:** Animated route arc with moving transit pulse, ETA progression, and risk checkpoints.
7. **FoodBiz AI:** Dynamic FSSAI regulatory decision tree lighting up conditional branches.

---

## ACT IV — THE HUMAN BEHIND THE SYSTEMS (Editorial Timeline)
- **Composition:** Horizontal/vertical precision hairline timeline (`2026 QueueFree Founder & CTO`, `2024–2028 HITS Chennai`, `2025 Amiecart Internship`, `2026 MedVision Finalist`, `Synk-F & IIS 7.0`).
- **Motion:** Scroll-scrubbed vermilion progress spine + staggered row reveals.

---

## ACT V — INTERACTIVE LABORATORY (`AI THAT / SHIPS`)
- **Composition:** Monumental 2-line destructible dot-matrix bricks (`AI THAT` / `SHIPS`), glowing vermilion paddle, 6-frame ball trail, dual-color shatter sparks, mouse/keyboard/touch controls.

---

## ACT VI — THE FINALE (`LET'S BUILD WHAT'S NEXT.`)
- **Transition:** Shared WebGL particles **converge smoothly from across the viewport into a calm orbital horizon** behind the monumental closing title, email (`sashiqrahman003@gmail.com`), GitHub, LinkedIn, QueueFree, and smooth `Back to top ↑` camera return.
