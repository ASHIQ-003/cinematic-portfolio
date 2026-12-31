# PARTICLE_BENCHMARK.md

Particle reconstruction and WebGL configuration benchmarks for Ashiq Rahman S's Hero portrait (`assets/personal/portrait.webp` → `public/data/portrait-particles.bin`).

---

## 1. Segmentation & Sampling Evolution

| Pass | Particle Count | Binary Size | Visual Findings |
| :--- | :--- | :--- | :--- |
| Pass 1 (Initial) | 90,000 | 703.1 KB | Accurate face/glasses/collar, white bg 100% removed, slightly bright outer hair halo. |
| Pass 2 (Refined — Selected) | **110,000** | **859.4 KB** | Softened hair halo (`rim_weight: 0.22` hair / `0.34` shoulders), higher Sobel edge weight (`0.75`) for eyes & glasses frames, S-curve midtone contrast (`1.28`). Crisp likeness with sculptural chiaroscuro depth. |
| Pass 3 (Live Motion Shader) | **110,000 + 1,200 ambient dust** | **859.4 KB** | Added multi-frequency breathing/Z-drift, sweeping silver sheen wave, tactile swirl cursor repulsion (`radius 0.46`), and raised framing (`offsetY: 0.14`, `scaleY: 0.92`) above `PORTFOLIO`. |

---

## 2. Adaptive Device Tiers

Because particles are randomly shuffled in `portrait-particles.bin`, any prefix slice renders a balanced full portrait:

| Device Tier | Active Particles | Approx. Vertex Buffer | Rationale |
| :--- | :--- | :--- | :--- |
| Mobile (`< 640px` or `≤ 2 cores`) | `28,000` | ~560 KB GPU | Smooth 60fps battery-friendly rendering |
| Tablet (`< 1024px` or `≤ 4 cores`) | `56,000` | ~1.1 MB GPU | Balanced detail + smoothness |
| Desktop (`≥ 1024px`, `> 4 cores`) | **`110,000` + `1,200` dust** | ~2.2 MB GPU | Maximum sculptural fidelity & crisp eyes/glasses |
| No-WebGL Fallback | Static WebP | ~78 KB | `public/images/portrait-fallback.webp` |

---

## 3. Shader Cost & Memory Hygiene
- Single draw call for portrait (`THREE.Points`, `ShaderMaterial`, `depthWrite: false`).
- Single draw call for ambient star-dust (`THREE.Points`, `PointsMaterial`).
- DPR capped at `Math.min(window.devicePixelRatio, 2)`.
- Render loop automatically pauses when scrolled off-screen (`IntersectionObserver`) or when `document.hidden === true`.
- Explicit disposal on unmount: `geometry.dispose()`, `material.dispose()`, `dustGeo.dispose()`, `dustMat.dispose()`, `renderer.dispose()`.
