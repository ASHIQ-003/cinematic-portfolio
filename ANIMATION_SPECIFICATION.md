# ANIMATION_SPECIFICATION.md

Every major motion sequence extracted from `Video-25207.mp4` and engineered as a cohesive, GPU-composited motion system.

---

## 1. Global Motion Architecture

- **Smooth Scroll:** **Lenis** (`lerp: 0.085`, `smoothWheel: true`) synced with `gsap.ticker` and `ScrollTrigger.update`. Disabled automatically when `prefers-reduced-motion: reduce`.
- **Primary Engine:** **GSAP 3 + ScrollTrigger** for sequenced timelines, scrubbed opacity reveals, hero scroll dispersion, and viewport entrances.
- **Hero Particles:** **Three.js `Points` + custom GLSL shader** (with automatic Canvas 2D fallback if WebGL context creation fails).
- **Mini-Game Physics:** Pure **HTML5 Canvas 2D** + `requestAnimationFrame` loop paused via `IntersectionObserver` whenever off-screen.
- **Pure CSS:** Infinite dual-row marquee (`THE STACK`), hairline arrow micro-transitions, nav active underline/color transitions.

### Easing Vocabulary
- **Architectural Settle:** `power4.out` (`cubic-bezier(0.16, 1, 0.3, 1)`) — headlines, wordmark reveals, panels
- **Snappy UI Micro:** `power3.out` (`cubic-bezier(0.22, 1, 0.36, 1)`) — arrows, buttons, nav state
- **Kinetic Morph:** `expo.inOut` (`cubic-bezier(0.87, 0, 0.13, 1)`) — dot → `!` → name → `PORTFOLIO`
- **Scrubbed Linear:** `none` — scroll-linked opacity reveal and particle dispersion progress

---

## 2. Detailed Sequence Specifications

### A. Opening Sequence (Preloader — First Visit per Session)
- **Trigger:** Initial page mount (skipped to final Hero state if `sessionStorage.getItem('portfolio_intro_seen') === '1'` or `prefers-reduced-motion: reduce`).
- **Duration:** ~`2.2s` total (no artificial stalling; completes as soon as fonts & portrait texture are ready).
- **Timeline (`gsap.timeline`):**
  1. `0.00s–0.30s`: Radial spotlight glow fades in (`opacity: 0 → 1`, `scale: 0.85 → 1`). Crisp white dot enters center.
  2. `0.30s–0.65s`: Dot stretches upward into tilted exclamation mark (`!`) with elastic settle.
  3. `0.65s–1.10s`: `!` rotates upright while `ASHIQ` reveals cleanly beside it (`clip-path` + `x` offset, `power4.out`). White dot anchors below stem.
  4. `1.10s–1.60s`: Kinetic scramble/morph transitions `ASHIQ` → `PORTFOLIO` (staggered per-character vertical slide/swap, `expo.inOut`).
  5. `1.60s–2.20s`: `PORTFOLIO` glides downward (`y: 0 → heroBottomAnchor`), subtitle `Founder & CTO · AI/ML Engineer` fades in (`opacity: 0 → 1`, `y: 10 → 0`), navbar fades in (`opacity: 0 → 1`, `y: -8 → 0`), and Hero particle shader animates `uAssembly: 0 → 1`.

### B. Hero Particle Portrait (WebGL / GLSL Shader)
- **Uniforms:**
  - `uTime` (continuous subtle breathing drift)
  - `uAssembly` (`0.0` scattered void → `1.0` crisp portrait)
  - `uScrollScatter` (`0.0` assembled → `1.0` exploded outward on scroll down, driven by ScrollTrigger `scrub: 0.6`)
  - `uMouse` (normalized pointer vector for subtle interactive repulsion on non-touch devices)
  - `uPixelRatio` (capped at `Math.min(window.devicePixelRatio, 2)`)
- **Point Count:** ~`18,000` (desktop), `~10,000` (tablet), `~5,500` (mobile).
- **Interruption / Reverse Scroll:** Fully deterministic function of `uScrollScatter` — scrolling back up cleanly reassembles the exact portrait with zero drift or stuck particles.
- **Off-screen Optimization:** Paused via `IntersectionObserver` once Hero leaves viewport.
- **Reduced Motion / No-WebGL Fallback:** Crisp static high-contrast stippled PNG/SVG portrait centered above `PORTFOLIO`.

### C. Navigation Active-Section Tracking
- **Trigger:** ScrollTrigger callbacks attached to each section (`#home`, `#about`, `#capabilities`, `#projects`, `#play`, `#contact`).
- **Behaviour:** Active link smoothly transitions color to `--accent-vermilion` (`#FF3B1D`, `220ms ease`). Navbar background gains subtle `rgba(0,0,0,0.84)` + bottom hairline after scrolling past `60px`.

### D. About / `Intro` Scrubbed Word Reveal
- **Initial State:** Each word `opacity: 0.18`.
- **Final State:** Each word `opacity: 1.0`.
- **Trigger:** `ScrollTrigger` on `#about` (`start: "top 75%"`, `end: "bottom 60%"`, `scrub: true`).
- **Stagger:** Sequential word progression (`0.04` stagger across the positioning paragraph).
- **Reduced Motion:** Full `opacity: 1.0` immediately.

### E. `THE STACK` Dual-Row Infinite Marquee
- **Trigger:** Continuous CSS GPU-composited `translateX(0 → -50%)` animation.
- **Row 1:** Leftward, `36s linear infinite`.
- **Row 2:** Rightward (opposing direction), `42s linear infinite`.
- **Interaction:** Pauses cleanly on `:hover`.
- **Reduced Motion:** Static wrapped flex grid.

### F. Capabilities (`WHAT I BUILD`) Editorial Rows
- **Entrance:** Rows fade/slide subtly upward (`y: 20 → 0`, `opacity: 0 → 1`, `duration: 0.6`, `stagger: 0.08`, `power3.out`, `start: "top 82%"`).
- **Hover:** Vermilion diagonal arrow translates `(+5px, +5px)`, row title nudges slightly right (`+6px`), hairline subtly brightens (`0.12 → 0.35`). Optional expandable detail drawer on click showing concrete systems built.

### G. Featured Engineering (Alternating Zigzag Showcases)
- **Visual Frame Entrance:** Subtle clip-path / scale settle (`scale: 1.04 → 1.0`, `opacity: 0 → 1`, `duration: 0.85`, `power4.out`).
- **Parallax:** Image inside frame drifts subtly (`yPercent: -4 → 4`) mapped via `ScrollTrigger` (`scrub: 0.8`).
- **Text Block Entrance:** Staggered reveal (Index/Tag → Title → Subtitle → Description → Action Links), `y: 22 → 0`, `duration: 0.7`, `stagger: 0.07`.
- **Reverse Scroll:** Never permanently hides content after reveal (`once: true` for entrance opacity, continuous scrub only for parallax).

### H. Interactive Playground (`BREAK IT IF YOU CAN`)
- **Canvas Render Loop:** Fixed-timestep ball/paddle/collision physics at 60fps.
- **Brick Layout:** Crisp white rounded-square dot-matrix bricks forming **`AI THAT SHIPS`** (or customizable message).
- **Interaction:**
  - Desktop: Pointer X tracking + `ArrowLeft`/`ArrowRight` keys.
  - Touch: Horizontal drag directly inside the canvas (`touch-action: none` on active paddle area only, never blocking page scroll outside).
- **Impact Juice:** Brief crisp white micro-flash / tiny debris dots when a brick shatters; score/remaining-brick counter updates in the micro HUD; vermilion `RESET` pill restores all bricks cleanly.
- **Pause Rule:** Automatically pauses when scrolled out of view or when `document.hidden === true`.

### I. Contact & `Back to top ↑`
- **Entrance:** Monumental stacked heading lines reveal with masked vertical slide (`yPercent: 100 → 0`, `duration: 0.8`, `stagger: 0.08`, `power4.out`).
- **Copy Email Interaction:** Instant clipboard write + inline state flip (`Copy email` → `Copied ✓` in vermilion tint for `2s`).
- **`Back to top ↑`:** Calls `lenis.scrollTo(0, { duration: 1.4, easing })` for the exact sweeping return-to-Hero motion shown at `00:43–00:45` in the reference video.

---

## 3. Reduced Motion Contract (`prefers-reduced-motion: reduce`)
- Preloader skipped → Hero renders immediately in its clean final state.
- Lenis smooth-scroll bypassed → native browser scroll.
- Hero portrait displays static crisp stippled rendering.
- `Intro` text renders at full `opacity: 1.0`.
- Marquee becomes a clean wrapped static grid.
- Canvas game remains playable only when the user explicitly clicks **Start** (no auto-motion).
