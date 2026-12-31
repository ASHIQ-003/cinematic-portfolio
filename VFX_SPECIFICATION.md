# VFX_SPECIFICATION.md

## 1. Real-Time GLSL Portrait & Curl-Noise Dispersion (`HeroParticles.tsx`)
- **Geometry:** 105,000 packed vertices (`Int16 x,y,z` + `Uint8 lum,rand`, `820.3 KB` binary) + 1,800 ambient depth particles.
- **Arc Assembly:** Particles travel along curved spiral trajectories (`cos/sin` angular interpolation) staggered by `aRand`.
- **Curl-Like Turbulence:** Multi-frequency harmonic displacement (`uTime`) + sweeping silver sheen wave across facial planes.
- **Cursor Vortex:** Smooth damped pointer repulsion (`radius: 0.46`) combining radial push and tangential swirl.
- **Scroll Dispersion:** Deterministic outward/forward/upward burst (`uScrollScatter` `0 → 1`) that cleanly reverses on scroll up.

## 2. Persistent Global Depth & Film Grain
- Subtle `0.032` SVG turbulence grain layer + localized radial spotlights per section.

## 3. Procedural Canvas 2D Destruction (`Playground.tsx`)
- Real-time 2-line dot-matrix bricks (`AI THAT` / `SHIPS`) with frame-rate-independent collision physics and white shatter debris particles.

## 4. Generative Web Audio Soundscape (`SoundEngine.ts` — Opt-In)
- Zero external MP3s. Pure Web Audio API synthesis: warm filtered low-pass drone (`55 Hz` + `110 Hz` fifth harmonic), subtle crystalline chime on chapter transitions, and crisp micro-click feedback—muted by default, toggleable anytime.
