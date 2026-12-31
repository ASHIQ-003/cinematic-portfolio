"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Pause, Play, RotateCcw } from "lucide-react";

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smoothstep = (e0: number, e1: number, x: number) => {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};
const easeOutExpo = (t: number) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t));
const easeInOutCubic = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

const SCENES = [
  { id: "identity", label: "01 I-IDENTITY", start: 0.0, end: 0.2, jump: 0.1 },
  { id: "flow", label: "02 FLOW MORPH", start: 0.2, end: 0.4, jump: 0.3 },
  { id: "neural", label: "03 NEURAL CUT", start: 0.4, end: 0.6, jump: 0.5 },
  { id: "languages", label: "04 LANGUAGES", start: 0.6, end: 0.82, jump: 0.71 },
  { id: "finale", label: "05 MONOGRAM", start: 0.82, end: 1.0, jump: 0.94 },
];

const PROJECT_LANGUAGES = [
  {
    name: "QueueFree",
    motion: "FLUID ROUTING",
    curve: "cubic-bezier(0.22, 1, 0.36, 1)",
    detail: "Continuous patient-token flow converging through priority lanes.",
    accent: "#38BDF8",
  },
  {
    name: "ParityX",
    motion: "PRECISION ALIGN",
    curve: "cubic-bezier(0.16, 1, 0.3, 1)",
    detail: "Dual document planes snapping into exact Hungarian row parity.",
    accent: "#E2E8F0",
  },
  {
    name: "LoanTrack",
    motion: "OPTICAL SWEEP",
    curve: "cubic-bezier(0.65, 0, 0.35, 1)",
    detail: "Sharp laser-beam pass validating structured invoice fields.",
    accent: "#F59E0B",
  },
  {
    name: "TurbofanGuard",
    motion: "MECHANICAL LOCK",
    curve: "cubic-bezier(0.34, 1.35, 0.64, 1)",
    detail: "Anticipation → axial explode → damped stage lock with follow-through.",
    accent: "#FF3B1D",
  },
  {
    name: "OrganBridge",
    motion: "URGENT ARC",
    curve: "cubic-bezier(0.2, 0.9, 0.3, 1)",
    detail: "High-priority ballistic corridor pulse linking origin to hospital.",
    accent: "#FB7185",
  },
];

interface ParticleSeed {
  lane: number;
  phase: number;
  speed: number;
  spread: number;
  size: number;
  vermilion: boolean;
}

export function MotionLabExperience() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const progressRef = useRef(0);
  const mouseRef = useRef({ x: 0, y: 0 });
  const fpsRef = useRef({ frames: 0, last: performance.now(), fps: 60, ms: 16.6 });

  const [progress, setProgress] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [fpsText, setFpsText] = useState("60 FPS · 16.6 ms");
  const [selectedLang, setSelectedLang] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);

  // Deterministic seed pool (never randomized per render -> 100% reversible scrubbing)
  const particles = useMemo<ParticleSeed[]>(() => {
    const out: ParticleSeed[] = [];
    for (let i = 0; i < 220; i++) {
      const s = Math.sin(i * 12.9898) * 43758.5453;
      const r1 = s - Math.floor(s);
      const s2 = Math.sin(i * 78.233) * 19283.4123;
      const r2 = s2 - Math.floor(s2);
      out.push({
        lane: (r1 - 0.5) * 2,
        phase: r2,
        speed: 0.4 + (i % 7) * 0.12,
        spread: 0.25 + r1 * 0.75,
        size: 1.1 + (i % 4) * 0.55,
        vermilion: i % 9 === 0,
      });
    }
    return out;
  }, []);

  useEffect(() => {
    const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (!mq) return;
    setReducedMotion(mq.matches);
    const fn = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", fn);
    return () => mq.removeEventListener("change", fn);
  }, []);

  useEffect(() => {
    progressRef.current = progress;
  }, [progress]);

  // Smooth autonomous playback across 18.0s demo reel
  useEffect(() => {
    if (!playing || reducedMotion) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      setProgress((prev) => {
        const next = prev + dt / 18;
        if (next >= 1) {
          setPlaying(false);
          return 1;
        }
        return next;
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, reducedMotion]);

  // Persistent GPU-composited Canvas: Directional Spline Flow + Neural Match-Cut Bifurcation + Monogram Axis
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth || window.innerWidth;
      const h = canvas.clientHeight || window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const onMove = (e: PointerEvent) => {
      mouseRef.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      mouseRef.current.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", onMove, { passive: true });

    let raf = 0;
    const render = (now: number) => {
      raf = requestAnimationFrame(render);

      // FPS meter (Motion Lab only)
      const f = fpsRef.current;
      f.frames++;
      if (now - f.last >= 500) {
        const fps = Math.round((f.frames * 1000) / (now - f.last));
        const ms = (now - f.last) / Math.max(1, f.frames);
        setFpsText(`${fps} FPS · ${ms.toFixed(1)} ms`);
        f.frames = 0;
        f.last = now;
      }

      const w = canvas.clientWidth || window.innerWidth;
      const h = canvas.clientHeight || window.innerHeight;
      const cx = w * 0.5;
      const cy = h * 0.5;
      const p = progressRef.current;
      const mx = mouseRef.current.x * 26;
      const my = mouseRef.current.y * 18;
      const t = reducedMotion ? 0 : now * 0.001;

      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = "#040406";
      ctx.fillRect(0, 0, w, h);

      // Ambient subtle vermilion core
      const glow = ctx.createRadialGradient(cx + mx * 0.25, cy + my * 0.25, 10, cx, cy, Math.max(w, h) * 0.42);
      glow.addColorStop(0, "rgba(255,59,29,0.16)");
      glow.addColorStop(0.5, "rgba(255,59,29,0.03)");
      glow.addColorStop(1, "rgba(4,4,6,0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);

      // 02 FLOW MORPH: Deterministic directional spline ribbons (zero random fog)
      const flowWeight = smoothstep(0.16, 0.25, p) * (1 - smoothstep(0.39, 0.46, p));
      if (flowWeight > 0.01) {
        const flowP = clamp01((p - 0.18) / 0.24);
        for (const pt of particles) {
          const u = (pt.phase + flowP * 1.45 * pt.speed + t * 0.03) % 1;
          const x = w * (u * 1.16 - 0.08) + mx * pt.spread * 0.4;
          const convergence = Math.sin(u * Math.PI);
          const yOffset = pt.lane * h * 0.34 * (1 - convergence * 0.72);
          const wave = Math.sin(u * Math.PI * 3 + pt.phase * 12) * 18 * (1 - convergence * 0.5);
          const y = cy + yOffset + wave + my * pt.spread * 0.35;

          const tailX = x - 18 * pt.speed;
          const alpha = flowWeight * Math.sin(u * Math.PI) * (pt.vermilion ? 0.92 : 0.48);
          ctx.beginPath();
          ctx.strokeStyle = pt.vermilion
            ? `rgba(255,59,29,${alpha.toFixed(3)})`
            : `rgba(228,232,240,${alpha.toFixed(3)})`;
          ctx.lineWidth = pt.size;
          ctx.moveTo(tailX, y);
          ctx.lineTo(x, y);
          ctx.stroke();
        }
      }

      // 03 NEURAL CUT: Condensed match-cut where the vermilion I bifurcates into synaptic branches
      const neuralWeight = smoothstep(0.38, 0.45, p) * (1 - smoothstep(0.58, 0.65, p));
      if (neuralWeight > 0.01) {
        const np = easeInOutCubic(clamp01((p - 0.40) / 0.20));
        const branches = 14;
        for (let i = 0; i < branches; i++) {
          const frac = (i / (branches - 1)) * 2 - 1;
          const targetX = cx + frac * w * 0.44;
          const targetY = cy + Math.sin(frac * Math.PI * 1.5 + t * 0.7) * h * 0.28 * np;
          const ctrlY = cy + frac * h * 0.14;

          ctx.beginPath();
          ctx.strokeStyle =
            i % 3 === 0
              ? `rgba(255,59,29,${(neuralWeight * 0.85).toFixed(3)})`
              : `rgba(215,222,235,${(neuralWeight * 0.35).toFixed(3)})`;
          ctx.lineWidth = i % 3 === 0 ? 1.8 : 1.0;
          ctx.moveTo(cx, cy);
          ctx.quadraticCurveTo(cx + frac * w * 0.18, ctrlY, cx + (targetX - cx) * np, cy + (targetY - cy) * np);
          ctx.stroke();

          // Pulse node riding the branch
          const px = cx + (targetX - cx) * np;
          const py = cy + (targetY - cy) * np;
          ctx.fillStyle = i % 3 === 0 ? "#FF3B1D" : "#E5E7EB";
          ctx.globalAlpha = neuralWeight;
          ctx.beginPath();
          ctx.arc(px, py, i % 3 === 0 ? 3.2 : 2.1, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
        }
        // Horizontal horizon cut pulse
        ctx.fillStyle = `rgba(255,59,29,${(neuralWeight * Math.sin(np * Math.PI) * 0.7).toFixed(3)})`;
        ctx.fillRect(cx - w * 0.48 * np, cy - 1, w * 0.96 * np, 2);
      }

      // PERSISTENT SIGNATURE "I" AXIS (ties 00:00 Identity directly to 100% Finale Monogram)
      const axisAlpha =
        smoothstep(0.0, 0.06, p) * 0.85 +
        smoothstep(0.82, 0.94, p) * 0.15;
      const finaleCollapse = easeOutExpo(smoothstep(0.84, 0.98, p));
      const axisHeight =
        p < 0.82 ? h * (0.28 + Math.sin(p * Math.PI) * 0.36) : Math.max(120, h * (0.58 - finaleCollapse * 0.24));
      const axisWidth = 3 + finaleCollapse * 7;

      // Subtle architectural crossbars collapsing back into the I monogram during Finale
      if (finaleCollapse > 0.01) {
        const barW = w * 0.45 * (1 - finaleCollapse * 0.78);
        ctx.fillStyle = `rgba(255,255,255,${(0.28 * finaleCollapse).toFixed(3)})`;
        ctx.fillRect(cx - barW, cy - axisHeight * 0.5, barW * 2, 1.5);
        ctx.fillRect(cx - barW, cy + axisHeight * 0.5, barW * 2, 1.5);
      }

      ctx.save();
      ctx.shadowColor = "rgba(255,59,29,0.9)";
      ctx.shadowBlur = 18 + finaleCollapse * 28;
      ctx.fillStyle = `rgba(255,59,29,${axisAlpha.toFixed(3)})`;
      ctx.fillRect(cx - axisWidth * 0.5, cy - axisHeight * 0.5, axisWidth, axisHeight);
      ctx.restore();
    };

    raf = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("pointermove", onMove);
    };
  }, [particles, reducedMotion]);

  // Strict non-overlapping scene weights
  const wId = 1 - smoothstep(0.17, 0.20, progress);
  const wFlow = smoothstep(0.21, 0.25, progress) * (1 - smoothstep(0.37, 0.40, progress));
  const wNeural = smoothstep(0.41, 0.45, progress) * (1 - smoothstep(0.57, 0.60, progress));
  const wLang = smoothstep(0.61, 0.65, progress) * (1 - smoothstep(0.79, 0.82, progress));
  const wFinale = smoothstep(0.83, 0.88, progress);

  const activeScene = SCENES.find((s) => progress >= s.start && progress < s.end) ?? SCENES[SCENES.length - 1];
  const langP = clamp01((progress - 0.61) / 0.20);
  const autoLangIdx = Math.min(PROJECT_LANGUAGES.length - 1, Math.floor(langP * PROJECT_LANGUAGES.length));
  const shownLangIdx = playing ? autoLangIdx : selectedLang;
  const shownLang = PROJECT_LANGUAGES[shownLangIdx];

  return (
    <div className="relative h-[100svh] w-full overflow-hidden bg-[#040406] text-white select-none">
      {/* Canvas Motion Engine */}
      <canvas ref={canvasRef} className="absolute inset-0 z-0 h-full w-full" />

      {/* Header (Motion Lab Only) */}
      <header className="fixed inset-x-0 top-0 z-40 border-b border-white/10 bg-black/80 backdrop-blur-md">
        <div className="site-container flex h-14 items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 font-mono text-[10px] tracking-[0.12em] text-zinc-300 uppercase hover:text-[#ff3b1d]"
            >
              <ArrowLeft size={12} />
              Live /
            </Link>
            <span className="hidden rounded border border-[#ff3b1d]/45 bg-[#ff3b1d]/10 px-2 py-0.5 font-mono text-[9px] tracking-[0.14em] text-[#ff3b1d] uppercase sm:inline-block">
              PHASE 14 · /MOTION-LAB
            </span>
          </div>

          <nav className="hidden items-center gap-1 lg:flex" aria-label="Motion Lab Scenes">
            {SCENES.map((sc) => {
              const isAct = activeScene.id === sc.id;
              return (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => {
                    setPlaying(false);
                    setProgress(sc.jump);
                  }}
                  className={`rounded-full px-2.5 py-1 font-mono text-[9px] tracking-[0.1em] uppercase transition-colors ${
                    isAct ? "bg-[#ff3b1d] text-white" : "text-zinc-400 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  {sc.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setPlaying(false);
                setProgress(0);
              }}
              className="inline-flex items-center gap-1 rounded-full border border-white/20 px-2.5 py-1 font-mono text-[9px] text-zinc-200 uppercase hover:border-white"
            >
              <RotateCcw size={10} />
              Reset
            </button>
            <button
              type="button"
              disabled={reducedMotion}
              onClick={() => setPlaying((p) => !p)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#ff3b1d] px-3.5 py-1 font-mono text-[10px] font-semibold tracking-[0.1em] text-white uppercase hover:bg-[#ff563a] disabled:opacity-40"
            >
              {playing ? <Pause size={10} /> : <Play size={10} />}
              {playing ? "Pause" : "Play 18s"}
            </button>
          </div>
        </div>
      </header>

      {/* Scene Overlays */}
      <main className="pointer-events-none relative z-20 flex h-full w-full items-center justify-center px-6">
        {/* 01 SIGNATURE I-IDENTITY & PHILOSOPHY */}
        {wId > 0.01 && (
          <div
            className="max-w-3xl text-center"
            style={{
              opacity: wId,
              transform: `translate3d(0, ${(1 - wId) * 20}px, 0) scale(${0.96 + wId * 0.04})`,
            }}
          >
            <p className="font-mono text-[10px] font-semibold tracking-[0.26em] text-[#ff3b1d] uppercase">
              RECURRING VISUAL SIGNATURE
            </p>
            <h1 className="text-metallic mt-3 font-display text-4xl leading-[0.94] font-extrabold tracking-tight uppercase sm:text-7xl">
              <span className="text-[#ff3b1d]">I</span> QUESTION.
              <br />
              <span className="text-[#ff3b1d]">I</span> ENGINEER.
              <br />
              <span className="text-[#ff3b1d]">I</span> BUILD.
            </h1>
            <p className="mx-auto mt-4 max-w-xl text-sm text-zinc-200 sm:text-base">
              Multidisciplinary engineer, researcher, and founder — one persistent vermilion axis connecting the opening glyph to the closing monogram.
            </p>
          </div>
        )}

        {/* 02 ORGANIC DIRECTIONAL PARTICLE MORPH */}
        {wFlow > 0.01 && (
          <div
            className="max-w-2xl text-center"
            style={{
              opacity: wFlow,
              transform: `translate3d(${(1 - wFlow) * -20}px, 0, 0)`,
            }}
          >
            <p className="font-mono text-[10px] font-semibold tracking-[0.24em] text-[#ff3b1d] uppercase">
              02 / DIRECTIONAL SPLINE FLOW
            </p>
            <h2 className="text-metallic mt-2 font-display text-3xl leading-[0.96] font-extrabold uppercase sm:text-6xl">
              Controlled Flow. Zero Random Fog.
            </h2>
            <p className="mx-auto mt-3 max-w-lg text-sm text-zinc-200">
              Deterministic particle ribbons curve around the persistent vermilion axis — 100% reversible during forward and backward scrubbing.
            </p>
          </div>
        )}

        {/* 03 CONDENSED NEURAL MATCH-CUT */}
        {wNeural > 0.01 && (
          <div
            className="max-w-2xl text-center"
            style={{
              opacity: wNeural,
              transform: `scale(${0.95 + wNeural * 0.05})`,
            }}
          >
            <p className="font-mono text-[10px] font-semibold tracking-[0.24em] text-[#ff3b1d] uppercase">
              03 / CONDENSED TRANSITION (2.5s)
            </p>
            <h2 className="text-metallic mt-2 font-display text-3xl leading-[0.96] font-extrabold uppercase sm:text-6xl">
              Thought Splits Into Systems.
            </h2>
            <p className="mx-auto mt-3 max-w-lg text-sm text-zinc-200">
              Replaces the redundant Engineering Mind card with a sharp match-cut bifurcation straight into the engineered project showcases.
            </p>
          </div>
        )}

        {/* 04 DISTINCT PROJECT MOTION LANGUAGES */}
        {wLang > 0.01 && (
          <div
            className="pointer-events-auto w-full max-w-3xl rounded-xl border border-white/15 bg-black/82 p-6 backdrop-blur-md sm:p-8"
            style={{ opacity: wLang }}
          >
            <p className="font-mono text-[10px] font-semibold tracking-[0.22em] text-[#ff3b1d] uppercase">
              04 / DISTINCT MOTION LANGUAGES
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {PROJECT_LANGUAGES.map((pl, idx) => (
                <button
                  key={pl.name}
                  type="button"
                  onClick={() => setSelectedLang(idx)}
                  className={`rounded-full border px-3 py-1 font-mono text-[10px] tracking-[0.1em] uppercase transition-colors ${
                    shownLangIdx === idx
                      ? "border-white bg-white text-black"
                      : "border-white/20 text-zinc-300 hover:border-white/60"
                  }`}
                >
                  {pl.name}
                </button>
              ))}
            </div>

            <div className="mt-6 border-t border-white/15 pt-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3
                  className="font-display text-3xl font-extrabold uppercase sm:text-4xl"
                  style={{ color: shownLang.accent }}
                >
                  {shownLang.name}
                </h3>
                <span className="font-mono text-[10px] tracking-[0.16em] text-zinc-300 uppercase">
                  {shownLang.motion}
                </span>
              </div>
              <p className="mt-2 text-sm text-zinc-200">{shownLang.detail}</p>

              {/* Live Timing Curve Demonstration Track */}
              <div className="relative mt-5 h-10 w-full overflow-hidden rounded-full border border-white/15 bg-zinc-950">
                <div
                  key={`${shownLang.name}-${Math.floor(progress * 20)}`}
                  className="absolute top-1/2 left-2 h-6 w-24 -translate-y-1/2 rounded-full"
                  style={{
                    backgroundColor: shownLang.accent,
                    transition: `transform 680ms ${shownLang.curve}`,
                    transform: `translate3d(${Math.round(clamp01((progress - 0.61) / 0.2) * 420)}%, -50%, 0)`,
                  }}
                />
              </div>
              <p className="mt-2 font-mono text-[9px] tracking-[0.12em] text-zinc-400 uppercase">
                EASING: {shownLang.curve}
              </p>
            </div>
          </div>
        )}

        {/* 05 FINALE I MONOGRAM CONVERGENCE */}
        {wFinale > 0.01 && (
          <div
            className="text-center"
            style={{
              opacity: wFinale,
              transform: `scale(${0.92 + wFinale * 0.08})`,
            }}
          >
            <p className="font-mono text-[10px] font-semibold tracking-[0.26em] text-[#ff3b1d] uppercase">
              05 / CLOSING SIGNATURE
            </p>
            <h2 className="mt-2 font-display text-4xl font-extrabold tracking-tight text-white uppercase sm:text-6xl">
              ASH<span className="text-[#ff3b1d]">I</span>Q RAHMAN S.
            </h2>
            <p className="mt-3 font-mono text-[10px] tracking-[0.18em] text-zinc-300 uppercase">
              I QUESTION. I ENGINEER. I BUILD.
            </p>
          </div>
        )}
      </main>

      {/* Bottom Interactive Scrubber & FPS Meter (Motion Lab Only) */}
      <footer className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-black/85 backdrop-blur-md">
        <div className="site-container flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-1 items-center gap-3">
            <span className="w-12 font-mono text-[10px] text-zinc-300">
              {Math.round(progress * 100)}%
            </span>
            <input
              type="range"
              min={0}
              max={1000}
              value={Math.round(progress * 1000)}
              aria-label="Scrub Phase 14 motion lab timeline"
              onChange={(e) => {
                setPlaying(false);
                setProgress(Number(e.target.value) / 1000);
              }}
              className="h-1.5 w-full cursor-pointer accent-[#ff3b1d]"
            />
          </div>
          <span className="font-mono text-[9px] tracking-[0.14em] text-zinc-400 uppercase sm:ml-4">
            {activeScene.label} · {fpsText}
          </span>
        </div>
      </footer>
    </div>
  );
}
