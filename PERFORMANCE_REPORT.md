# PERFORMANCE_REPORT.md

Measured build artifacts and verified runtime telemetry (no fabricated Lighthouse scores — Lighthouse CLI was not run in this environment).

---

## 1. Production Build Measurements (`next build`)

| Route | Size | First Load JS |
| :--- | :--- | :--- |
| `/` (Complete portfolio + Three.js + GSAP + Lenis) | **195 kB** | **298 kB** |
| `/_not-found` | 994 B | 104 kB |
| `/icon.svg` | 0 B | 0 B |
| `/opengraph-image` | 131 B | 103 kB |
| `/robots.txt` | 131 B | 103 kB |
| `/sitemap.xml` | 131 B | 103 kB |
| **Shared JS** | — | **103 kB** |

## 2. Binary & Media Assets
- `public/data/portrait-particles.bin`: **859.4 KB** raw packed binary (`int16(x,y,z) + uint8(lum,rand)` for 110,000 particles — 3× smaller than raw `Float32Array`).
- `public/images/portrait-fallback.webp`: static monochrome fallback for unsupported WebGL.
- Fonts (`Inter`, `Inter Tight`, `JetBrains Mono`): self-hosted via `next/font/google` with `display: "swap"`.

## 3. Runtime Browser Telemetry (`localhost:3000`)
- Console / WebGL errors: **0**
- Failed network requests: **0 / 16** (all HTTP 200)
- Desktop horizontal overflow (`1440×900`): **0 px**
- Mobile horizontal overflow (`390×844`): **0 px**

## 4. Lighthouse Audit Note
Automated Lighthouse CLI is not installed in the sandboxed shell. To measure exact desktop/mobile LCP, CLS, TBT, and Lighthouse scores directly in Chrome/Brave DevTools:
1. Open `http://localhost:3000` in an Incognito/Private window.
2. Open DevTools → **Lighthouse** → run **Desktop** and **Mobile** audits.
