# Phase 10.2 — FPS Decision, Benchmark & 30.0-Second Timing Plan

## 1. Resolving 24 FPS vs 30 FPS (Measured on RTX 3050)

Measured baseline from Phase 10.1 (`render_phase10_1_proof.py`, `1280×720`, Cycles OPTIX, 24 samples, denoised):
- **Measured Cycles render time:** `13m 17.8s` for `72` frames (**`11.08 s/frame`**)
- **Measured WebP payload (`q=82`):** `2.06 MB` for `72` frames (**`29.4 KB/frame`**)
- **Uncompressed RGBA frame in RAM:** `1280 × 720 × 4 bytes` = **`3.69 MB/frame`**
- **System FFmpeg:** Not installed (`NO_FFMPEG`), though Blender 5.3.1 can output H.264 MP4 directly via its bundled FFmpeg encoder.

| Option | Total Frames (30.0s) | Est. Cycles Time (24 smp) | Est. WebP Payload | Naive All-Frames RAM | Sliding-Window RAM (24 frames) |
| --- | ---: | ---: | ---: | ---: | ---: |
| **24 FPS (Recommended)** | **720** | ~2h 13m *(or ~35–50m @ 12 smp + OptiX)* | **~21.2 MB** *(~4–6 MB MP4)* | ~2.65 GB *(unsafe)* | **~88 MB *(safe)*** |
| **30 FPS** | **900** | ~2h 46m *(or ~45–65m @ 12 smp + OptiX)* | ~26.5 MB *(~5–7 MB MP4)* | ~3.32 GB *(unsafe)* | **~88 MB *(safe)*** |

### Unambiguous Production Decision
- **Lock `24 FPS` cinematic source (`720` frames = `30.0s`)** for the full **Cycles OPTIX** production render:
  1. Genuine film cadence (matches the studio-title-sequence brief).
  2. Saves **~33 minutes** of RTX 3050 GPU render time and **~5.3 MB** of network payload versus 30 FPS.
  3. Delivered via **intra-keyframe H.264 MP4** (for desktop) or **chunked WebP with an LRU sliding decoded cache (`max 24 frames`, `~88 MB` peak RAM)** — **never** decoding all 720 frames into memory at once.
  4. **Mobile fallback:** Serves a crisp 12-frame-per-second or poster-backed adaptive stream on narrow/low-memory viewports and respects `prefers-reduced-motion`.

---

## 2. Unambiguous 30.0-Second Timing Plan (`720` Frames @ `24 FPS`)

Every transition uses the **signature vermilion `I` light motif** as a physical match cut (slit → signal bus → machined beam → peak axis → monolith column → horizon portal).

| # | Sequence | Time | Duration | Frames | Internal Object Transformation | Kinetic Typography Placement |
| --- | --- | --- | ---: | --- | --- | --- |
| **01** | **THE HUMAN** — *I see problems differently.* | `00:00.0–00:05.0` | `5.0s` | `000–119` | Architectural fins slide outward to reveal authentic portrait (zero face occlusion); sweeping key light carves relief; vermilion floor slit extends forward | **Lower-left** masked reveal, tight tracking |
| **02** | **THE INTELLIGENCE** — *I engineer intelligence.* | `00:05.0–00:10.5` | `5.5s` | `120–251` | Floor slit lifts into a vertical signal bus; 7 anodized computational layers assemble axially as vermilion & cyan pulse rings branch through | **Right-aligned** mid-lower editorial stack |
| **03** | **THE BUILDER** — *I turn complexity into systems.* | `00:10.5–00:16.0` | `5.5s` | `252–383` | Wafers fold into interlocking brushed-aluminum & copper chassis blades; fasteners & busbars lock into place with mechanical follow-through | **Top-left** crisp architectural lockup |
| **04** | **THE RESEARCHER** — *I question. Experiment. Validate.* | `00:16.0–00:21.0` | `5.0s` | `384–503` | Machined module expands into a dynamic multi-ridge analytical loss/uncertainty surface that oscillates, filters, and converges to a vermilion optimum | **Lower-left** wide display scale |
| **05** | **THE FOUNDER** — *I build beyond the prototype.* | `00:21.0–00:25.5` | `4.5s` | `504–611` | Optimum ridge extrudes upward into ordered structural tiers and light pathways symbolizing ideas moving from sketch to working system | **Center-left** calm editorial statement |
| **06** | **THE VISION** — *I want to build what matters.* | `00:25.5–00:30.0` | `4.5s` | `612–719` | Structural tiers part laterally into a monumental obsidian sanctuary colonnade; camera traverses toward the saturated `#FF3B1D` horizon slit (handoff → Neural Manifold) | **Centered monumental** closing title |

### Content Guardrails
- **Zero** project names, project counts, certificates, or Engineering Archive repeats.
- **Zero** hardcoded age.
- Exact capabilities reflected: AI/ML, deep learning, computer vision, NLP, LLMs, autonomous agents, full-stack development, software architecture, cybersecurity, infrastructure, research, product thinking, technical leadership, and entrepreneurship.

---

## 3. Recommended Render Execution Strategy (Before Committing Full GPU Time)
1. **Stage A (Immediate, done in `/about-lab`):** Fractional cross-frame blend interpolation + varied kinetic typography compositions so you can preview the pacing and typographic choreography right now with zero extra GPU wait.
2. **Stage B (Full 720-frame Cycles render):** Run `12`–`16` samples + OptiX denoising (typically **2× faster**, `~4–6 s/frame`, `~48–72 min` total for all 720 frames) OR `24` samples overnight (`~2h 13m`), outputting directly to `public/about-seq/` and MP4 via Blender's internal FFmpeg.
