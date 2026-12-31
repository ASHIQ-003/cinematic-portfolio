# Ashiq Rahman S — Personal Portfolio

Cinematic dark editorial personal portfolio built with **Next.js (App Router)**, **TypeScript (strict)**, **Tailwind CSS v4**, **Lenis**, **GSAP + ScrollTrigger**, **Three.js + custom GLSL shaders**, and **HTML5 Canvas 2D**.

## Highlights

- **Kinetic Opening Sequence:** `DOT → ! → ASHIQ → PORTFOLIO` (session-aware, skipped for returning visitors and `prefers-reduced-motion`).
- **GPU-Accelerated Particle Portrait:** `110,000` individually rendered Three.js particles generated directly from Ashiq's foreground-segmented portrait (`scripts/process_portrait.py`), with organic assembly, idle drift, cursor repulsion, deterministic scroll dispersion, reverse-scroll reassembly, adaptive device tiers (`28k / 56k / 110k`), and static fallback.
- **Editorial Storytelling:** Scroll-scrubbed `Intro`, dual-row opposing `THE STACK` marquee, hairline `WHAT I BUILD` accordion, and 7 bespoke dark architectural project showcases (**QueueFree Technologies**, **ParityX**, **LoanTrack**, **TurbofanGuard**, **ReadLipsProject**, **FoodBiz AI**, **OrganBridge**).
- **Interactive Playground:** Playable Canvas 2D brick-breaker spelling **`AI THAT SHIPS`** with vermilion paddle, shatter shards, mouse/keyboard/touch controls, and auto-pause off-screen.
- **Closing Contact Experience:** `LET'S BUILD WHAT'S NEXT.`, `mailto:` conversation link, clipboard `Copy email` with fallback, social links, and smooth `Back to top ↑`.

## Local Development

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Production Build & Checks

```bash
npm run typecheck
npm run lint
npm run build
npm run start
```

## Updating Content

All personal details, navigation, stack tags, capabilities, projects, and journey entries live in a single typed file:

- `src/data/portfolio.ts`

To regenerate the Hero particle buffers after updating `assets/personal/portrait.webp`:

```bash
python scripts/process_portrait.py
```

## Documentation

- [REFERENCE_ANALYSIS.md](./REFERENCE_ANALYSIS.md)
- [DESIGN_SYSTEM.md](./DESIGN_SYSTEM.md)
- [ANIMATION_SPECIFICATION.md](./ANIMATION_SPECIFICATION.md)
- [ASSET_REQUIREMENTS.md](./ASSET_REQUIREMENTS.md)
- [IMPLEMENTATION_PLAN.md](./IMPLEMENTATION_PLAN.md)
- [VISUAL_ACCEPTANCE_CRITERIA.md](./VISUAL_ACCEPTANCE_CRITERIA.md)
- [VISUAL_QA_REPORT.md](./VISUAL_QA_REPORT.md)
