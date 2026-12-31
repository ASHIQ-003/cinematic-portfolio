# PRODUCTION_PLAN.md

1. **Pre-Production** — Completed (`FILM_TREATMENT.md` through `CAMERA_CHOREOGRAPHY.md`).
2. **Core Animation & VFX Upgrade** — Upgrade `HeroParticles.tsx` with true camera dolly-in (`z: 3.9 → 2.75`), curved spiral arc assembly, and scroll-reactive curl turbulence.
3. **Opt-In Web Audio Soundscape** — Build lightweight `src/lib/sound.ts` (Web Audio API ambient drone + harmonic chapter chimes, muted by default).
4. **Directed Film Mode + HUD** — Build `Watch Film` autonomous 70-second guided walkthrough with Pause/Resume, Skip Chapter, Exit, and `ACT I–V` progress indicator, plus Audio toggle in Navbar.
5. **Mastering & Verification** — Run `tsc --noEmit`, `eslint .`, `next build`, verify live in browser (`localhost:3000`), and produce `FINAL_CINEMATIC_QA.md`.
