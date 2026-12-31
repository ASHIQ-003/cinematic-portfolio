# DESIGN_SYSTEM.md

A centralized visual token specification derived directly from `Video-25207.mp4` and adapted for **Ashiq Rahman S**.

---

## 1. Color Palette

Strict monochrome void with a single disciplined vermilion accent — zero purple/blue AI gradients, zero glassmorphism clutter.

| Token | Hex / Value | Usage |
| :--- | :--- | :--- |
| `--bg-void` | `#000000` | Primary global canvas background |
| `--bg-surface` | `#0A0A0A` | Minimalist bordered panels (Intro card, Contact metadata panel, Game arena) |
| `--bg-surface-elevated` | `#111111` | Hover surface states, subtle button hover fill |
| `--border-hairline` | `rgba(255, 255, 255, 0.12)` | Horizontal dividers (`WHAT I BUILD`), panel strokes, footer separator |
| `--border-subtle` | `rgba(255, 255, 255, 0.07)` | Soft inner card dividers and marquee separators |
| `--text-primary` | `#FFFFFF` | Monumental display titles, revealed intro text, active copy |
| `--text-silver-end` | `#9CA3AF` | Subtle bottom/right stop for metallic display wordmark gradient (`#FFFFFF` → `#D4D8DF` → `#8E95A2`) |
| `--text-secondary` | `#A1A1AA` | Project descriptions, subtitles, secondary metadata |
| `--text-muted` | `#6B7280` | Eyebrow labels, inactive micro-captions, dimmed pre-reveal text (`opacity: 0.18`–`0.35`) |
| `--accent-vermilion` | `#FF3B1D` | Active nav link, index numbers, diagonal arrows (`↘`), primary CTA button, game paddle |
| `--accent-vermilion-hover` | `#FF563A` | Hover state for primary CTA and interactive controls |
| `--accent-vermilion-glow` | `rgba(255, 59, 29, 0.25)` | Subtle localized glow on the game paddle & active indicators only |

### Metallic Wordmark Gradient (Reference-Faithful)
Used **only** on the Hero `PORTFOLIO` / Preloader wordmark and the `Intro` display title:
```css
background: linear-gradient(180deg, #FFFFFF 0%, #F3F4F6 48%, #9AA3B2 100%);
-webkit-background-clip: text;
-webkit-text-fill-color: transparent;
```

---

## 2. Typography

The reference uses a crisp, tight-tracked, bold neo-grotesk / geometric display sans-serif paired with a sharp monospace/micro-caps utility font for eyebrows, indices, and metadata.

### Font Pairing (Google Fonts — free, self-hostable via `next/font/google`)
- **Display & Headings:** `Space Grotesk` or `Plus Jakarta Sans` / `Inter Tight` (Recommendation: **`Inter Tight`** for monumental tight-tracked headlines like `PORTFOLIO`, `FEATURED ENGINEERING`, `LET'S BUILD INTELLIGENT SYSTEMS.` — it closely mirrors the reference's heavy, tightly kerned geometric sans silhouette).
- **Body & UI:** **`Inter`** (400, 500, 600) for crisp readability in editorial descriptions and nav items.
- **Technical Micro-Labels & Indices:** **`JetBrains Mono`** (400, 500) for `01 / 07`, timestamps, HUD counters, eyebrows, and stack metadata.

### Type Scale (Desktop 1440px → Mobile 390px)

| Role | Desktop | Tablet | Mobile | Weight | Line-Height | Tracking |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Hero Wordmark (`PORTFOLIO`) | `clamp(4.5rem, 15.5vw, 15rem)` | `13vw` | `15vw` | `800` | `0.86` | `-0.045em` |
| Section Monumental (`FEATURED ENGINEERING`, `WHAT I BUILD`, `LET'S BUILD...`) | `clamp(2.8rem, 6.2vw, 5.8rem)` | `7vw` | `2.4rem` | `800` | `0.90` | `-0.035em` |
| Intro Heading (`Intro`) | `clamp(3rem, 7vw, 6.5rem)` | `8vw` | `3.2rem` | `800` | `0.92` | `-0.04em` |
| Project Display Title | `clamp(1.85rem, 3.2vw, 3rem)` | `2.2rem` | `1.75rem` | `700` | `1.02` | `-0.025em` |
| Capability Row Title | `clamp(1.1rem, 1.9vw, 1.6rem)` | `1.25rem` | `1.05rem` | `700` | `1.2` | `-0.01em` |
| Intro Editorial Statement | `clamp(1.05rem, 1.35vw, 1.35rem)` | `1.05rem` | `0.98rem` | `600` | `1.45` | `-0.01em` |
| Body Copy | `0.95rem` | `0.95rem` | `0.92rem` | `400` | `1.6` | `0` |
| Nav Links / Eyebrows / Micro HUD | `0.7rem` (11px) | `0.7rem` | `0.68rem` | `500` | `1.2` | `+0.12em` (uppercase) |

---

## 3. Layout Grid & Spacing

- **Container Max Width:** `1360px` (with generous horizontal padding: `clamp(1.25rem, 4vw, 3.5rem)`).
- **Grid Structure:** 12-column fluid CSS Grid on desktop (`gap: 24px`–`40px`); 1-column vertical stack on mobile (`< 768px`).
- **Vertical Section Rhythm:**
  - Hero: `100svh` (pinned/sticky canvas for particle morph & scroll dispersion)
  - Intro / About: `padding-block: clamp(5rem, 12vw, 10rem)`
  - Stack Marquee: `padding-block: 3rem` (integrated at base of Intro, separated by subtle hairline)
  - Capabilities (`WHAT I BUILD`): `padding-block: clamp(5rem, 11vw, 9rem)`
  - Featured Engineering (7 Projects): `padding-block: clamp(5rem, 11vw, 9rem)` with `clamp(4.5rem, 9vw, 8rem)` vertical gap between alternating project rows
  - Interactive Playground (`PLAY`): `padding-block: clamp(5rem, 10vw, 8rem)`
  - Contact & Closing CTA: `padding-top: clamp(5rem, 11vw, 9rem)`, `padding-bottom: 2.5rem`
- **Corner Radius:** Sharp/architectural discipline:
  - Panels & Media Frames: `4px`–`8px` (never overly rounded pills for large containers)
  - Buttons (`Start a conversation`, `Copy email`, `RESET`): `9999px` (pill shape matching reference)
  - Social Icon Buttons: `4px`–`6px` square (`36px × 36px`)

---

## 4. Lighting, Depth & Surface Rules

1. **Preloader Radial Glow:** Single soft radial gradient behind the preloader center:
   `radial-gradient(circle, rgba(255,255,255,0.14) 0%, rgba(255,255,255,0.03) 38%, rgba(0,0,0,0) 70%)`.
2. **Media Frame Lighting:** Each project UI mockup sits in a dark studio frame with very subtle edge vignette and faint rim contrast (`border: 1px solid rgba(255,255,255,0.08)`).
3. **Zero Unjustified Glassmorphism:** No heavy frosted glass overlays. Navigation uses a subtle solid/90%-opaque black fade (`rgba(0,0,0,0.82)` + `backdrop-filter: blur(8px)`) **only** when scrolled past the hero so text remains razor-legible.
4. **Hairline Precision:** Structural separation is achieved through `1px` crisp dividers and negative space — never thick drop shadows.

---

## 5. Responsive Adaptation Philosophy

- **Desktop (`1280px–1920px+`):** Full reference fidelity — WebGL particle portrait, hover-reactive project parallax, dual-row marquee, alternating zigzag showcases, full keyboard+mouse breakout arena.
- **Tablet (`768px–1024px`):** Slightly reduced particle count (~60%) for smooth 60fps; zigzag layout preserves 2-column proportion where comfortable, tightening horizontal gutters.
- **Mobile (`360px–430px`):**
  - Top nav collapses cleanly to `ASHIQ RAHMAN` left + minimalist `MENU` toggle right (full-screen black overlay drawer with large stacked vermilion-accented links).
  - Hero keeps the monumental `PORTFOLIO` wordmark anchored low with scaled stippled portrait centered above (reduced particle count ~35% for battery & GPU performance, zero cursor repulsion).
  - Zigzag projects stack cleanly: **Visual Preview → Metadata → Title → Description → Links**.
  - Capabilities rows maintain crisp index + title + vermilion arrow with comfortable touch targets (`min-height: 56px`).
  - Interactive `BREAK IT IF YOU CAN` canvas adapts aspect ratio and supports direct **touch drag** for the red paddle.
  - Contact stacks left CTA block above the bordered metadata panel with full-width tap-friendly buttons.
