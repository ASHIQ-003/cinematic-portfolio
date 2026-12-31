# PERFORMANCE_BUDGET.md

| Metric | Target Budget | Enforcement Mechanism |
| :--- | :--- | :--- |
| **Desktop Frame Rate** | **60 FPS** sustained | Single `requestAnimationFrame` loop; DPR capped at `1.5`; zero React `setState` inside scroll/RAF ticks |
| **Active Particle Tiers** | Desktop `65k` / Tablet `36k` / Mobile `18k` | Adaptive prefix slicing of `portrait-particles.bin` |
| **First Load JS (`/`)** | **≤ 320 kB** | Raw Three.js + GSAP + Lenis (no heavy R3F/Drei overhead) |
| **Binary Particle Payload** | **≤ 850 KB** (`820.3 KB`) | 8-byte quantized `Int16`/`Uint8` buffer |
| **Off-Screen Suspension** | `0%` GPU waste when hidden | Pause WebGL & Playground `raf` when `document.hidden === true` or canvas out of view |
| **CLS** | **0.00** | Fixed `100svh` canvas + reserved aspect ratios on simulations |
| **Accessibility** | Full keyboard + `Skip Intro` + `prefers-reduced-motion` | Semantic HTML landmarks, ARIA labels, WebGL fallback |
