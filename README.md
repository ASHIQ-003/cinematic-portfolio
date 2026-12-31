# Ashiq Rahman S. — Cinematic Engineering Portfolio

> **I QUESTION. I ENGINEER. I BUILD.**  
> Founder & CTO, QueueFree Technologies · AI/ML Engineer · Software Developer

An interactive cinematic portfolio combining **Blender Cycles OPTIX**, **Three.js / WebGL**, **custom GLSL shaders**, **GSAP**, and **Lenis** with a fast, recruiter-friendly **Quick Explore** alternative (`/production`).

---

## Key Features

- **Signature Identity Loop (`DOT → ! → I → ASHIQ → I → PORTFOLIO → HERO → … → ASH[I]Q RAHMAN S.`)**  
  One continuous vermilion `#FF3B1D` **`I`** glyph anchors both the opening sequence and closing personal identity lockup.
- **Six-Chapter About Me (`720` Native `24 FPS` Cycles OPTIX Frames)**  
  `1920×1080` path-traced environments compressed to **`25.22 MB` WebP** (`35.9 KB/frame` avg), lazily fetched only after leaving the Hero, rendered via exact nearest-frame drawing (`globalAlpha = 1.0`) with an **LRU decoded-bitmap cache capped at `12` frames (`~99.5 MB` peak RAM)** and automatically evicted when entering Three.js.
- **Seven Interactive 3D Engineering Showcases (`0.86 MB` Total GLB)**  
  Hierarchy-preserved Blender 5.3.1 meshopt GLB models in a single persistent WebGL stage (`UnifiedProjectStage.tsx`):
  - **QueueFree Technologies** — Healthcare SaaS OPD queue & patient routing
  - **ParityX** — Bilingual exam document alignment & verification
  - **LoanTrack / LoanSure** — Optical invoice scanning & duplicate detection
  - **TurbofanGuard** — NASA C-MAPSS RUL prediction & mechanical cutaway
  - **ReadLipsProject** — 3D CNN + BiLSTM + CTC visual speech recognition
  - **FoodBiz AI** — FSSAI regulatory compliance decision engine
  - **OrganBridge** — Time-critical organ transport corridor & ETA tracking
- **Curated Engineering Archive (15 Projects)**  
  Zero-nested-scroll editorial index with multi-category filtering, instant search, compressed WebP previews (`0.22 MB` total), and full case-study modals with shareable `?project=<id>` deep links.
- **Three Ways to Explore**
  1. **`Play Film`** — Concise `~2:00` guided cinematic reel with float64 subpixel-safe autoplay (60 / 120 / 144 Hz safe).
  2. **Manual Scroll (Default)** — Full documentary problem, solution, engineering, and role explanations at your own pace.
  3. **`Quick Explore` (`/production`)** — Lightweight, scannable recruiter view with direct access to projects, GitHub, LinkedIn, and contact.

---

## Tech Stack

- **Framework:** Next.js 15 (App Router), React, TypeScript, Tailwind CSS
- **3D & Shaders:** Three.js, GLSL, Blender 5.3.1 (Cycles OPTIX, meshopt GLB)
- **Motion & Scroll:** GSAP, Lenis, Canvas 2D
- **Asset Optimization:** Pillow WebP batch encoding, `Cache-Control: public, max-age=31536000, immutable`

---

## Local Development

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Verification Commands

```bash
npm run typecheck
npm run lint
npm run build
npm run start
```

---

## Deployment (Vercel)

1. Connect `ASHIQ-003/cinematic-portfolio` with default branch set to **`master`**.
2. Set the environment variable:
   ```env
   NEXT_PUBLIC_SITE_URL=https://your-domain.com
   ```
3. Deploy with standard Next.js preset (`npm run build`).
4. Verify `/`, `/cinematic`, `/production`, `/robots.txt`, `/sitemap.xml`, `/icon.svg`, and `/opengraph-image`.

---

## Repository Structure

```text
src/
  app/                  # Production routes (/, /cinematic, /production, SEO metadata)
  components/
    animatic/           # Persistent particle, neural hub & portrait WebGL canvas
    cinematic/          # Film experience, About Me chapter, 7-GLB stage, Archive, modals
    production/         # Lightweight Quick Explore experience
  data/                 # Portfolio identity, case studies, 15-project archive
  lib/                  # Adaptive playback timeline & utilities
public/
  about-seq/            # 720 optimized 1080p WebP Cycles frames (25.22 MB)
  models/               # 7 meshopt Blender GLB assets (0.86 MB)
  previews/             # Compressed archive preview WebPs (0.22 MB)
  images/               # Authentic portrait assets
blender/
  source/               # Editable .blend files
  scripts/              # bpy generation & rendering scripts
experimental_routes/    # Archived prototype routes (excluded from production build)
```

---

## License

All personal photography, branding, and custom 3D renders © Ashiq Rahman S.
