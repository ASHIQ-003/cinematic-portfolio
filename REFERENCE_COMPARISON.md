# REFERENCE_COMPARISON.md

Side-by-side comparison between `Video-25207.mp4` and the current live implementation (`localhost:3000`).

| Timestamp | Reference Video (`Video-25207.mp4`) | Current Implementation | Classification |
| :--- | :--- | :--- | :--- |
| **00:00–00:07** | Black void + radial glow → dot → `!` → `ADITHYA` → kinetic swap to `PORTFOLIO` | Black void + soft radial glow → dot → `!` → `ASHIQ` → kinetic swap to `PORTFOLIO` | **Intentional adaptation** (original identity) |
| **00:08–00:15** | Monochrome stippled portrait above giant metallic `PORTFOLIO`, minimal top navbar with red active link, subtitle left, `↓` cue right | **110,000-particle Three.js GLSL portrait** of Ashiq + **1,200 ambient dust particles**, metallic `PORTFOLIO` wordmark, fixed navbar with `#FF3B1D` active link, subtitle + tagline left, `↓` cue right | **Intentional improvement** (real photo reconstruction + cursor vortex + sheen wave) |
| **00:16** | Scroll disperses particles outward into void | Deterministic GLSL radial/Z burst mapped to ScrollTrigger `scrub: 0.55`; cleanly reassembles on reverse scroll | **Fidelity match** |
| **00:17–00:18** | Asymmetric `Intro` + dark bordered card with scrubbed opacity word reveal | Exact matching layout & GSAP scrubbed word reveal | **Fidelity match** |
| **00:19–00:20** | Dual-row opposing `THE STACK` marquee | Dual-row opposing seamless CSS marquee (`flex-nowrap whitespace-nowrap`, pause on hover) | **Fidelity match** |
| **00:21–00:23** | Right-aligned `WHAT WE CAN DO` + hairline rows `01`–`05` + red `↘` | Right-aligned `WHAT I BUILD` + hairline rows `01`–`05` + interactive accordion detail + `#FF3B1D` `↘` | **Intentional improvement** |
| **00:24–00:30** | Alternating zigzag dark UI project showcases | Alternating zigzag showcases for all 7 projects with bespoke dark architectural previews (zero fake stats) | **Acceptable adaptation** (awaiting real UI captures) |
| **00:31–00:37** | Canvas 2D destructible `AI THAT SHIPS` brick-breaker + red paddle | Playable Canvas 2D `AI THAT SHIPS` brick-breaker + glowing vermilion paddle + shatter shards + score/reset + touch support | **Fidelity match** |
| **00:38–00:45** | `LET'S BUILD INTELLIGENT SYSTEMS.` + CTA pills + bordered metadata panel + `Back to top ↑` | `LET'S BUILD WHAT'S NEXT.` + `mailto:` + `Copy email` + metadata panel + smooth Lenis `Back to top ↑` | **Intentional adaptation** |
