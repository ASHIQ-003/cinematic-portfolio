# RENDERING_ARCHITECTURE.md

## 1. Persistent WebGL World (`<WorldCanvas />`)
Instead of trapping Three.js inside `<section id="home">`, a single `<WorldCanvas />` component mounts fixed at `inset-0 z-[1] pointer-events-none`:

- **Single `THREE.WebGLRenderer`:** `antialias: false`, `alpha: true`, `powerPreference: "high-performance"`, DPR capped at `Math.min(dpr, 1.5)`.
- **Shared Multi-Target Particle Geometry (`BufferGeometry`):**
  - `position` (`vec3`): `aTarget0` — Ashiq's Portrait (from `public/data/portrait-particles.bin`)
  - `aTarget1` (`vec3`): Procedural 3D **Neural Network & Data Pipeline Graph** (layered input/hidden/output clusters + helical data buses)
  - `aTarget2` (`vec3`): Calm **Orbital Horizon Ring** for Act VI Finale
  - `aLum` (`float`), `aRand` (`float`)
- **Custom Vertex Shader (`WorldParticles.vert`):**
  - Interpolates `mix(aTarget0, aTarget1, uNeuralMix)` and `mix(..., aTarget2, uHorizonMix)` with **3D curl-like sinusoidal turbulence** peaking at transition midpoints (`sin(t * PI)`).
  - Applies cursor vortex repulsion in Act I/II and subtle camera-space depth parallax throughout.
- **Custom Photo Shader (`PortraitCutout.frag`):**
  - Replaces linear `opacity` crossfade with a **procedural noise-thresholded SDF dissolve** (`smoothstep(edge - 0.12, edge + 0.12, noiseVal + uPhotoReveal)`), so Ashiq's opaque cutout (`portrait-cutout.png`) materializes organically out of the converging particles with zero crossfade ghosting.
- **Procedural Neural Edge Lines (`THREE.LineSegments`):**
  - Subtle hairline connections between Act II neural cluster hubs whose `opacity` fades cleanly in as `uNeuralMix → 1`.

## 2. DOM Layering & Scroll Sync
- `src/lib/worldState.ts`: Lightweight mutable singleton ref (`scrollProgress`, `introProgress`, `mouseNDC`, `neuralMix`, `horizonMix`) updated by Lenis/GSAP without triggering React re-renders.
- Sections (`Act I`–`Act VI`) sit at `relative z-10 bg-transparent` so the persistent 3D world remains visible through every act.

## 3. Clean Retirement of Legacy Files
During Phase 4 production, remove unused legacy components (`Preloader.tsx`, `CinemaAtmosphere.tsx`, `FilmDirectorHUD.tsx`, `sound.ts`) and replace `HeroParticles.tsx` with the persistent `WorldCanvas.tsx`.
