# ASSET_REQUIREMENTS.md

All visual assets required to faithfully recreate the reference aesthetic using **100% original or appropriately licensed assets** belonging to **Ashiq Rahman S**.

---

## 1. Critical User-Supplied Assets

| Asset | Purpose | Recommended Specification | Fallback if Delayed |
| :--- | :--- | :--- | :--- |
| **Portrait Photo of Ashiq Rahman S** | Sampled by WebGL GLSL shader to generate the Hero stippled point-cloud portrait (seen at `00:11–00:15` in reference) | High-contrast front or 3/4 portrait, plain dark background, strong rim/key lighting, `≥ 1200×1200px` PNG/JPG/WebP. *(Sunglasses optional — clean glasses or natural silhouette works equally well once converted to halftone points.)* | Procedural geometric monogram / neural-grid stippled silhouette built purely in Three.js, clearly marked for swap when photo arrives. |
| **Real Project Screenshots** (optional enhancement) | Device/UI frames in `FEATURED ENGINEERING` zigzag rows | Dark-mode UI captures of QueueFree, ParityX, LoanTrack, TurbofanGuard, ReadLipsProject, FoodBiz AI, OrganBridge (`16:10`, `≥ 1280×800px` PNG/WebP). | Custom-engineered, domain-authentic high-resolution **dark architectural UI diagrams / interactive visual compositions** rendered natively in HTML/SVG/Canvas (zero fake metrics, zero stock photos). |
| **Contact Email & Verified Repo URLs** | `Copy email` button, `Start a conversation ↗`, and per-project GitHub/live links | Direct email string + public URLs for each repo on `github.com/ASHIQ-003` (or exact org/username). | Omit unverified links rather than inventing broken URLs. |

---

## 2. Project-Specific Visual Treatments (No Identical Templates)

Every featured project receives a distinct, grounded visual preview matching the reference's moody dark studio-frame aesthetic:

1. **QueueFree Technologies** *(Flagship Founder Spotlight)* — Real-time OPD token & patient flow cockpit visualization (dark sleek hardware frame, live queue lane status flow, zero fabricated traction numbers). Live link: `https://queuefreehealth.com`.
2. **ParityX** — Multilingual exam translation alignment view showing parallel source/target segments, formula parity highlights, and discrepancy flags.
3. **LoanTrack** — Document verification pipeline frame showing extraction stages, purpose-match matrix, and risk-review checklist layout.
4. **TurbofanGuard** — NASA C-MAPSS predictive maintenance visual showing sensor degradation curves / RUL uncertainty band diagram (labeled clearly as conceptual architecture or verified repo output once confirmed).
5. **ReadLipsProject** — Video-to-text spatiotemporal frame sequence visualization showing mouth-region ROI grid and sequence alignment strip.
6. **FoodBiz AI** — Regulatory compliance intelligence interface showing FSSAI rule lookup & checklist mapping flow.
7. **OrganBridge** — Route/logistics decision-support spatial corridor visual showing hospital node coordination flow.

---

## 3. Fonts (Free & Open-Source — Self-Hosted via `next/font/google`)

| Family | License | Usage |
| :--- | :--- | :--- |
| **Inter Tight** (Weights `600`, `700`, `800`) | SIL OFL 1.1 | Monumental display wordmark, section titles, project headings |
| **Inter** (Weights `400`, `500`, `600`) | SIL OFL 1.1 | Body copy, navigation, UI controls |
| **JetBrains Mono** (Weights `400`, `500`) | SIL OFL 1.1 | Micro-labels, indices (`01 / 07`), marquee tags, game HUD |

---

## 4. Icons & Graphics

- **Icons:** `lucide-react` (MIT License) for crisp monochrome arrows (`↗`, `↘`, `↑`, `↓`), copy icon, menu toggle, and social marks.
- **No Stock Imagery:** Zero Unsplash/Pexels random filler photos.
- **No Reference Extraction:** Zero frames, portraits, or UI screenshots copied from `Video-25207.mp4`.
- **No Video Embedding:** All animations are real code (GSAP, Lenis, Three.js/GLSL, Canvas 2D).

---

## 5. Generated Brand & SEO Assets

- `app/icon.svg` — Minimal geometric `A.` / `!` monogram favicon in pure black & white with vermilion dot.
- `app/opengraph-image.tsx` — Dynamic `1200×630` dark editorial OG image matching the Hero visual language (`ASHIQ RAHMAN S` / `Founder & CTO · AI/ML Engineer`).
