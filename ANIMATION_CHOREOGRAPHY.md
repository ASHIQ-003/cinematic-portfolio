# ANIMATION_CHOREOGRAPHY.md

## 1. Master Clock & Synchronization
- **Single RAF Loop Owner:** Lenis drives smooth scroll (`lerp: 0.12`), synced to `gsap.ticker` (`lagSmoothing(0)`).
- **WorldCanvas Sync:** Reads a single mutable `worldState` ref (`scrollProgress`, `scrollVelocity`, `introProgress`, `mouseNDC`) inside Three.js's single `requestAnimationFrame` loop—eliminating competing React `setState` re-renders during scroll!

## 2. Opening Shot Timing (`0.0s → 6.8s`)
- `0.00–0.40s`: Radial void glow + dot anticipation drop (`y: -12 → 0`, `back.out(2)`).
- `0.40–0.70s`: Dot stretches into tilted `!` (`scaleY: 0 → 1`, `rotate: -9deg`, `expo.out`).
- `0.70–1.45s`: `!` straightens and glides horizontally to exact measured `x` of `I` in `ASHIQ` (`expo.inOut`), while `A S H` and `Q` emerge via GPU `yPercent` masks.
- `1.70–2.50s`: `A S H` and `Q` retract; persistent `I` glides to exact measured `x` of `I` in `PORTFOLIO`; `P O R T F O L` and `O` expand symmetrically from either side of `I`.
- `2.65–3.80s`: **Same `PORTFOLIO` element** glides physically to upper Hero (`y: riseY`, `power3.inOut`) and cross-tints to metallic vermilion (`#FF563A → #FF3B1D → #7F1507`).
- `2.80–5.20s`: 65,000 particles spiral in (`uMorph: 0 → 1`) and dissolve via **SDF noise-threshold shader** into the opaque `portrait-cutout.png` sitting in front of `PORTFOLIO`.
- `4.20–5.40s`: `ASHIQ RAHMAN S.` + role + `Explore Work` settle cleanly in lower-left; Navbar fades in.
- **Skip Intro:** Pressing `Esc` or scrolling immediately fast-forwards the timeline cleanly to resting Hero state.

## 3. Reverse Scroll Guarantee
All scroll-driven uniforms (`uScrollProgress`, `uMorphNeural`, `uMorphHorizon`) are pure functions of `ScrollTrigger` progress (`0.0 → 1.0`). Reverse scrolling from Act VI back to Act I deterministically reconstructs the Neural Graph, streams particles back into Ashiq's portrait, and restores `PORTFOLIO`.
