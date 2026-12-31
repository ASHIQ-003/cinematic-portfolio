# ASSET_PRODUCTION_PLAN.md

## 1. Existing Verified Personal Assets (Preserved)
| Asset | Path | Role | Status |
| :--- | :--- | :--- | :--- |
| Original Portrait | `assets/personal/portrait.webp` | Master source photo | Verified (`1024×1024`) |
| Particle Binary Buffer | `public/data/portrait-particles.bin` | 105k importance-sampled `(x,y,z,lum,rand)` points | Verified (`820.3 KB`) |
| Defringed RGBA Cutout | `public/images/portrait-cutout.png` | Opaque foreground portrait for Act I occlusion | Verified (zero white outline) |
| Static WebP Fallback | `public/images/portrait-fallback.webp` | No-WebGL / reduced-motion fallback | Verified |

## 2. Procedural & Simulation Assets to Build (Phase 3–4)
1. **3D Neural & Pipeline Target Generator (`src/lib/neuralTopology.ts`):** Pure math generator mapping 65,000 particle indices onto layered 3D neural nodes + synaptic pathways + edge-segment indices.
2. **Orbital Horizon Target (`src/lib/neuralTopology.ts`):** Smoothly distributes particles into a wide tilted horizon ring for Act VI.
3. **7 Live Interactive Domain Simulations (`src/components/simulations/`):**
   - `QueueFreeSim.tsx`: Interactive Canvas/SVG OPD patient arrival & doctor routing simulation.
   - `ParityXSim.tsx`: Interactive bilingual segmentation, semantic alignment, and math-AST discrepancy highlighter.
   - `LoanTrackSim.tsx`: Step-by-step invoice OCR bounding-box disassembly & duplicate/purpose verification flow.
   - `TurbofanSim.tsx`: Animated axial turbine schematic + live NASA C-MAPSS sensor stream & RUL uncertainty band.
   - `ReadLipsSim.tsx`: Animated facial/lip landmark mesh + temporal feature heatmap + decoded character stream.
   - `OrganBridgeSim.tsx`: Interactive transport route arc with live transit node, ETA progression, and risk signals.
   - `FoodBizSim.tsx`: Interactive FSSAI regulatory decision tree where clicking business parameters lights up compliance branches.

*All simulations are clearly labeled as illustrative engineering demonstrations unless backed by verified user screenshots.*
