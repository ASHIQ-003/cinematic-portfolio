# CREATIVE_DIRECTION.md — OPERATION: BEYOND THE CODE

## 1. Diagnosis of Current Architecture (Observed Bottlenecks)
Inspecting `src/` (`HeroParticles.tsx`, `AboutIntro.tsx`, `Capabilities.tsx`, `FeaturedWork.tsx`, `ProjectVisuals.tsx`, `ContactFooter.tsx`) reveals why the site still feels like a conventional stacked portfolio:
- **Isolated WebGL Scope:** `HeroParticles.tsx` is trapped inside `<section id="home">`. Once scrolled past `100svh`, the 3D world disappears and the remaining 80% of the page is standard HTML sections.
- **Crossfade Portrait:** `photoMat.opacity` and `vAlpha` currently use a linear opacity crossfade rather than a spatially coherent luminance-thresholded shader dissolve.
- **Traditional UI Patterns:** `Capabilities.tsx` is a click-to-expand accordion; `ProjectVisuals.tsx` relies primarily on static 2D UI mockups rather than real-time domain simulations.
- **Unused Legacy Files:** `Preloader.tsx`, `CinemaAtmosphere.tsx`, `FilmDirectorHUD.tsx`, and `sound.ts` remain in `src/` from earlier iterations and should be retired cleanly during the Phase 4 rebuild.

## 2. Core Creative Mandate
> **The website itself is the animation.**  
> One persistent WebGL world (`<WorldCanvas />`) + one scroll-controlled 3D camera + shared 65,000-particle geometry that morphs continuously from **Ashiq's Portrait (Act I)** → **3D Neural & Data Pipeline Graph (Act II)** → **Engineering Simulations (Act III)** → **Orbital Horizon Finale (Act VI)**.

## 3. Art Direction & Visual Grammar
- **Palette:** Pure Obsidian Void (`#000000`), Deep Studio Slate (`#08080A`), Metallic Silver-White (`#FFFFFF → #8E97A6`), Surgical Vermilion (`#FF3B1D` / `#FF563A`).
- **Typography:** Monumental condensed geometric display (`Inter Tight`, `800`, `-0.048em` tracking) paired with crisp `Inter` editorial body and `JetBrains Mono` technical telemetry.
- **Depth Layers (Every Act):**
  1. **Background (`z = -2..0`):** Monumental display typography / spatial grid / orbital dust.
  2. **Middle-Ground (`z = 0..1`):** Shared 65,000-particle morphing geometry & 3D technical simulations.
  3. **Foreground (`z = +1..2`):** Unobstructed editorial copy, interactive controls, and crisp portrait occlusion.
- **Strict Prohibitions:** Zero purple AI gradients, zero glassmorphic card grids, zero white portrait outlines, zero floating badge clutter, zero abrupt DOM cuts.
