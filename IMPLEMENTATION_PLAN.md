# IMPLEMENTATION_PLAN.md

Phased engineering blueprint for executing **Ashiq Rahman S**'s portfolio after Phase 0 approval.

---

## 1. Selected Technical Stack

Only dependencies justified by the reference video will be installed:

- **Framework:** Next.js (App Router, TypeScript strict mode)
- **Styling:** Tailwind CSS v4 + custom CSS variables (`DESIGN_SYSTEM.md`)
- **Smooth Scroll:** `lenis`
- **Motion Choreography:** `gsap` + ScrollTrigger plugin
- **Hero Particle Portrait:** `three` + `@types/three` (raw lightweight Three.js `Points` + custom GLSL shaders inside an isolated client component — lighter and faster than pulling in heavy R3F/Drei wrappers when only one particle scene is needed)
- **Icons:** `lucide-react`
- **Interactive Playground:** Native HTML5 Canvas 2D (zero extra libraries)

---

## 2. Proposed File Architecture

```text
src/
├── app/
│   ├── layout.tsx              # Fonts, metadata, JSON-LD Person schema, Lenis wrapper
│   ├── globals.css             # Design tokens, metallic gradients, marquee keyframes, hairline utils
│   ├── page.tsx                # Server shell assembling all sections cleanly
│   ├── icon.svg                # Geometric monogram favicon
│   ├── opengraph-image.tsx     # Dynamic dark editorial OG preview
│   ├── sitemap.ts              # SEO sitemap
│   └── robots.ts               # SEO robots.txt
├── data/
│   └── portfolio.ts            # Central typed content config (zero hardcoded strings in components)
├── components/
│   ├── layout/
│   │   ├── SmoothScroll.tsx    # Lenis + GSAP ScrollTrigger sync provider
│   │   ├── Navbar.tsx          # Minimal fixed header + active vermilion section tracker + mobile drawer
│   │   └── Preloader.tsx       # Dot → ! → ASHIQ → PORTFOLIO kinetic morph (session-aware)
│   ├── sections/
│   │   ├── Hero.tsx            # Sticky hero with WebGL particle portrait + PORTFOLIO wordmark
│   │   ├── HeroParticles.tsx   # Three.js Points + custom GLSL shader + Canvas 2D fallback
│   │   ├── AboutIntro.tsx      # Asymmetric Intro + ScrollTrigger scrubbed word reveal + Stack marquee
│   │   ├── Capabilities.tsx    # Hairline editorial numbered rows (01–05) with vermilion arrows
│   │   ├── FeaturedWork.tsx    # Alternating zigzag showcases for all 7 projects + QueueFree spotlight
│   │   ├── ProjectVisuals.tsx  # Bespoke dark studio UI/architecture previews per project
│   │   ├── Playground.tsx      # Interactive Canvas 2D "BREAK IT IF YOU CAN" brick-breaker game
│   │   └── ContactFooter.tsx   # Closing CTA, Copy email, metadata panel, Back to top ↑
│   └── ui/
│       └── ErrorBoundary.tsx   # WebGL / Canvas graceful fallback wrapper
public/
└── images/
    └── portrait-placeholder.png # Replaced immediately once Ashiq provides his high-contrast portrait
```

---

## 3. Execution Phases

| Phase | Scope | Exit Gate |
| :--- | :--- | :--- |
| **Phase 0** *(Current)* | Reference inspection + 6 spec documents | **User review & approval** |
| **Phase 1 — Foundation** | Next.js + TS strict + Tailwind setup, design tokens, fonts, typed `portfolio.ts` content config | Clean build + dev server runs with zero TS/ESLint errors |
| **Phase 2 — Opening & Hero** | Preloader kinetic morph, fixed Navbar + active vermilion spy, Hero wordmark, Three.js GLSL particle portrait + scroll dispersion + fallback | Visually matches reference `00:00`–`00:16` in live browser |
| **Phase 3 — Core Sections** | About `Intro` (scrubbed word reveal), `THE STACK` dual-row marquee, `WHAT I BUILD` hairline rows | Matches reference `00:17`–`00:23` with smooth scroll timing |
| **Phase 4 — Featured Work & QueueFree** | Alternating zigzag showcases for QueueFree (flagship), ParityX, LoanTrack, TurbofanGuard, ReadLipsProject, FoodBiz AI, OrganBridge | Matches reference `00:24`–`00:30` with distinct visual identity per project |
| **Phase 5 — Interactive Playground & Contact** | Playable `BREAK IT IF YOU CAN` Canvas 2D game (`AI THAT SHIPS`), Contact closing screen, `Copy email`, `Back to top ↑` Lenis sweep | Matches reference `00:31`–`00:45`; playable via mouse, keyboard, and touch |
| **Phase 6 — Responsive & Accessibility** | Test & tune at 1920×1080, 1440×900, 1280×720, 1024×768, 768×1024, 430×932, 390×844, 360×800; mobile drawer; reduced motion | Zero horizontal overflow, crisp touch controls, keyboard accessible |
| **Phase 7 — Visual QA & Refinement** | Live browser screenshots across every section + scroll positions; compare side-by-side against reference frames; **2 deliberate visual polish passes** | Documented in `VISUAL_QA_REPORT.md` |
| **Phase 8 — Production Audit** | TypeScript, ESLint, `next build`, console-error check, broken-link check, Lighthouse audit, `PERFORMANCE_REPORT.md` | Ready for deployment (no public deploy without approval) |

---

## 4. Open Questions Requiring Your Confirmation Before Phase 1

1. **Portrait Photo:** Can you share a high-contrast portrait photo (dark background preferred) for the Hero stippled particle portrait? (If you'd prefer to start with a procedural geometric/monogram fallback and swap it later, confirm.)
2. **GitHub / Project Verification:** `https://github.com/ASHIQ-003` was not publicly indexed in search results. Are your repos public under that exact handle, or should I use specific repository URLs you provide?
3. **Contact Email:** What email address should power the `Copy email` button and `Start a conversation ↗` CTA?
4. **Achievements / Experience:** Are there specific verified internships, hackathons, awards, or research publications you want included alongside QueueFree and your B.Tech program?
5. **Playground Text:** In the interactive brick-breaker (`00:31`), should the destructible dot-matrix bricks spell **`AI THAT SHIPS`** (exact reference) or a custom phrase like **`BUILT TO SHIP`**?
