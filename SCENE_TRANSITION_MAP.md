# SCENE_TRANSITION_MAP.md

Continuous state machine mapping global scroll progress (`0.0 → 1.0`) and opening timeline (`0s → 6.8s`) to WebGL camera, particle morph targets, and DOM layers.

```mermaid
flowchart LR
  O["00:00-00:05: DOT -> ! -> ASHIQ -> I -> PORTFOLIO"] --> A1["ACT I: PORTFOLIO rises vermilion + Particles->Photo SDF Dissolve"]
  A1 -->|"Scroll: Portrait bursts into curl-noise stream"| A2["ACT II: Particles morph into 3D Neural Graph + Intro"]
  A2 -->|"Scroll: Graph recedes into subtle depth grid"| A3["ACT III: 7 Live Engineering Simulations"]
  A3 -->|"Scroll: Spine locks into timeline"| A4["ACT IV: Human Behind Systems Timeline"]
  A4 -->|"Scroll: Focus shifts to 2D Canvas"| A5["ACT V: AI THAT / SHIPS Laboratory"]
  A5 -->|"Scroll: Particles reconverge to orbital horizon"| A6["ACT VI: Finale & Back-to-Top Dolly"]
```

| Boundary | Scroll Range | Particle Morph State | Camera Motion | DOM Choreography |
| :--- | :--- | :--- | :--- | :--- |
| Opening → Act I | `0.00` (time `0–6.8s`) | `0 → Portrait` (`aTarget0`) + SDF photo reveal | Lock `z: 2.75`, subtle pointer tilt | `PORTFOLIO` rises & shifts vermilion; `ASHIQ RAHMAN S.` reveals below |
| Act I → Act II | `0.04 → 0.22` | `Portrait → Curl Stream → Neural Graph` (`aTarget1`) | Dolly `(0, 0, 2.75) → (0.35, -0.1, 3.15)` | `Intro` words illuminate sequentially; `THE STACK` glides |
| Act II → Act III | `0.22 → 0.34` | `Neural Graph → Sparse Depth Dust` | Pan `(0.35, -0.1) → (0, 0)` | `FROM PROBLEM TO SYSTEM` header + QueueFree simulation enters |
| Act III → Act IV | `0.34 → 0.72` | Ambient orbital depth dust | Subtle per-stage `rotateY(±4deg → 0)` parallax | 7 interactive simulations cycle cleanly |
| Act IV → Act V | `0.72 → 0.86` | Subtle background dust | Pause heavy WebGL point updates off-focus | Timeline spine + `AI THAT / SHIPS` Canvas 2D takes focus |
| Act V → Act VI | `0.86 → 1.00` | `Dust → Converged Orbital Horizon` (`aTarget2`) | Settle `z: 3.4` | `LET'S BUILD WHAT'S NEXT.` masked line rise + contact panel |
