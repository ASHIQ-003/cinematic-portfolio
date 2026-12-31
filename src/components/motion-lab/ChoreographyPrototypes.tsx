"use client";
/* eslint-disable @next/next/no-img-element */

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Compass, Pause, Play, RotateCcw } from "lucide-react";
import { PORTFOLIO } from "@/data/portfolio";

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smoothstep = (e0: number, e1: number, x: number) => {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};
const easeInOutExpo = (x: number) => {
  const t = clamp01(x);
  if (t === 0) return 0;
  if (t === 1) return 1;
  return t < 0.5 ? Math.pow(2, 20 * t - 10) / 2 : (2 - Math.pow(2, -20 * t + 10)) / 2;
};

type ProtoId = "hero-to-about" | "vision-to-queuefree" | "turbine-to-monogram";

const PROTOTYPES: {
  id: ProtoId;
  num: string;
  title: string;
  subtitle: string;
  durationSec: number;
}[] = [
  {
    id: "hero-to-about",
    num: "01",
    title: "Hero → About Me",
    subtitle: "Camera pushes through the vermilion I slit directly into the Cycles portrait.",
    durationSec: 6.5,
  },
  {
    id: "vision-to-queuefree",
    num: "02",
    title: "Vision → QueueFree",
    subtitle: "Sanctuary horizon beam transforms physically into the clinical OPD routing corridor.",
    durationSec: 7.0,
  },
  {
    id: "turbine-to-monogram",
    num: "03",
    title: "TurbofanGuard → I Monogram",
    subtitle: "Mechanical cutaway converges symmetrically into the closing vermilion I signature.",
    durationSec: 6.5,
  },
];

export function ChoreographyPrototypes() {
  const [activeId, setActiveId] = useState<ProtoId>("hero-to-about");
  const [p, setP] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  const current = PROTOTYPES.find((x) => x.id === activeId) ?? PROTOTYPES[0];

  useEffect(() => {
    const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (!mq) return;
    setReducedMotion(mq.matches);
    const fn = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", fn);
    return () => mq.removeEventListener("change", fn);
  }, []);

  useEffect(() => {
    if (!playing || reducedMotion) return;
    let raf = 0;
    let last = performance.now();
    const step = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      setP((prev) => {
        const next = prev + dt / current.durationSec;
        if (next >= 1) {
          setPlaying(false);
          return 1;
        }
        return next;
      });
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [playing, reducedMotion, current.durationSec]);

  useEffect(() => {
    if (reducedMotion) return;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      setTilt({
        x: (e.clientX / window.innerWidth - 0.5) * 2,
        y: (e.clientY / window.innerHeight - 0.5) * 2,
      });
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [reducedMotion]);

  const selectProto = (id: ProtoId) => {
    setPlaying(false);
    setActiveId(id);
    setP(0);
  };

  // --- Prototype 01: Hero -> About Me (I Beam Slit Push-Through) ---
  const hPush = easeInOutExpo(smoothstep(0.22, 0.88, p));
  const hSlitHalfPct = 0.25 + hPush * 50; // opens physically from center 0.5% sliver to 100% viewport
  const hHeroScale = 1 + hPush * 0.24;
  const hPortraitScale = 1.14 - hPush * 0.14;
  const hEdgeFlare = Math.sin(clamp01((p - 0.22) / 0.58) * Math.PI);
  const hHeroCopyOpacity = 1 - smoothstep(0.18, 0.36, p);
  const hAboutCopyOpacity = smoothstep(0.68, 0.88, p);

  // --- Prototype 02: Vision -> QueueFree (Horizon Beam Corridor Transform) ---
  const vDrive = easeInOutExpo(smoothstep(0.14, 0.84, p));
  const vBeamWidth = 10 + vDrive * 90;
  const vBeamHeight = 100 - vDrive * 99.6; // vertical vermilion portal rotates/compresses into crisp horizontal routing line
  const vVisionScale = 1 + vDrive * 0.55;
  const vHospitalScale = 1.18 - vDrive * 0.18;
  const vTempShift = smoothstep(0.32, 0.78, p); // #FF3B1D warm obsidian -> #38BDF8 clinical light
  const vVisionCopy = 1 - smoothstep(0.16, 0.36, p);
  const vQueueCopy = smoothstep(0.62, 0.82, p);

  // --- Prototype 03: TurbofanGuard -> Closing I Monogram ---
  const tCollapse = easeInOutExpo(smoothstep(0.18, 0.82, p));
  const tClipX = tCollapse * 49.4; // cutaway closes symmetrically onto the central vertical vermilion I axis
  const tTurbineOpacity = 1 - smoothstep(0.68, 0.86, p);
  const tMonoReveal = smoothstep(0.62, 0.86, p);
  const tBarHalfW = (1 - smoothstep(0.45, 0.92, p)) * 38;
  const tTurbineCopy = 1 - smoothstep(0.16, 0.34, p);

  const px = tilt.x * 14;
  const py = tilt.y * 10;

  return (
    <div className="relative h-[100svh] w-full overflow-hidden bg-[#040406] text-white select-none">
      {/* Minimal Top Bar */}
      <header className="fixed inset-x-0 top-0 z-50 border-b border-white/10 bg-black/80 backdrop-blur-md">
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
              PHASE 14.1 · 3 TRANSITION PROTOTYPES
            </span>
          </div>

          <nav className="flex items-center gap-1" aria-label="Transition Prototypes">
            {PROTOTYPES.map((item) => {
              const active = item.id === activeId;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => selectProto(item.id)}
                  className={`rounded-full px-3 py-1 font-mono text-[9px] tracking-[0.1em] uppercase transition-colors ${
                    active ? "bg-[#ff3b1d] text-white" : "text-zinc-300 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  {item.num}
                  <span className="ml-1.5 hidden md:inline">{item.title}</span>
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setPlaying(false);
                setP(0);
              }}
              className="inline-flex items-center gap-1 rounded-full border border-white/20 px-2.5 py-1 font-mono text-[9px] text-zinc-200 uppercase hover:border-white"
            >
              <RotateCcw size={10} />
              <span className="hidden sm:inline">Reset</span>
            </button>
            <button
              type="button"
              disabled={reducedMotion}
              onClick={() => {
                if (p >= 0.99) setP(0);
                setPlaying((v) => !v);
              }}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#ff3b1d] px-3.5 py-1 font-mono text-[10px] font-semibold tracking-[0.1em] text-white uppercase hover:bg-[#ff563a] disabled:opacity-40"
            >
              {playing ? <Pause size={10} /> : <Play size={10} />}
              {playing ? "Pause" : "Play"}
            </button>
          </div>
        </div>
      </header>

      {/* ============================================================
          PROTOTYPE 01: HERO -> ABOUT ME (Real Portrait & Cycles 0060)
      ============================================================ */}
      {activeId === "hero-to-about" && (
        <div className="relative h-full w-full overflow-hidden bg-black">
          {/* Outgoing Layer: Hero Wordmark & Authentic Portrait */}
          <div
            className="absolute inset-0 flex items-center justify-center"
            style={{
              transform: `scale(${hHeroScale}) translate3d(${-px * 0.4}px, ${-py * 0.3}px, 0)`,
              opacity: 1 - smoothstep(0.62, 0.88, p),
            }}
          >
            <img
              src="/images/portrait-photo.webp"
              alt="Ashiq Rahman S."
              className="h-[78svh] w-auto object-contain opacity-90 [mask-image:linear-gradient(to_bottom,black_62%,transparent_100%)]"
            />
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_22%,rgba(0,0,0,0.85)_78%)]" />
          </div>

          {/* Incoming Layer: Real Cycles OPTIX Human Render revealed PHYSICALLY inside the widening I slit */}
          <div
            className="absolute inset-0"
            style={{
              clipPath: `inset(0 ${Math.max(0, 50 - hSlitHalfPct)}% 0 ${Math.max(0, 50 - hSlitHalfPct)}%)`,
            }}
          >
            <img
              src="/about-seq/frame_0060.webp"
              alt="Phase 10.2 Cycles OPTIX Human Sequence"
              className="h-full w-full object-cover"
              style={{
                transform: `scale(${hPortraitScale}) translate3d(${px * 0.35}px, ${py * 0.25}px, 0)`,
              }}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-black/45" />
          </div>

          {/* Physical Vermilion I Slit Edges driving the transition */}
          {hEdgeFlare > 0.01 && (
            <>
              <div
                className="pointer-events-none absolute inset-y-0 w-[3px] bg-[#ff3b1d]"
                style={{
                  left: `${Math.max(0, 50 - hSlitHalfPct)}%`,
                  opacity: hEdgeFlare,
                  boxShadow: "0 0 28px rgba(255,59,29,0.95)",
                }}
              />
              <div
                className="pointer-events-none absolute inset-y-0 w-[3px] bg-[#ff3b1d]"
                style={{
                  right: `${Math.max(0, 50 - hSlitHalfPct)}%`,
                  opacity: hEdgeFlare,
                  boxShadow: "0 0 28px rgba(255,59,29,0.95)",
                }}
              />
            </>
          )}

          {/* Persistent Center I Axis (before opening) */}
          {p < 0.26 && (
            <div
              className="pointer-events-none absolute top-1/2 left-1/2 h-[42svh] w-[3px] -translate-x-1/2 -translate-y-1/2 bg-[#ff3b1d]"
              style={{
                opacity: 1 - smoothstep(0.20, 0.26, p),
                boxShadow: "0 0 24px rgba(255,59,29,0.9)",
              }}
            />
          )}

          {/* Hero Philosophy Typography */}
          {hHeroCopyOpacity > 0.01 && (
            <div
              className="site-container pointer-events-none absolute inset-x-0 bottom-20 z-20"
              style={{
                opacity: hHeroCopyOpacity,
                transform: `translate3d(0, ${(1 - hHeroCopyOpacity) * 18}px, 0)`,
              }}
            >
              <p className="font-mono text-[10px] font-semibold tracking-[0.24em] text-[#ff3b1d] uppercase">
                I QUESTION. I ENGINEER. I BUILD.
              </p>
              <h1 className="text-metallic mt-1.5 font-display text-4xl leading-[0.94] font-extrabold tracking-tight uppercase sm:text-7xl">
                ASH<span className="text-[#ff3b1d]">I</span>Q RAHMAN S.
              </h1>
            </div>
          )}

          {/* Incoming About Me Typography */}
          {hAboutCopyOpacity > 0.01 && (
            <div
              className="site-container pointer-events-none absolute inset-x-0 bottom-20 z-20"
              style={{
                opacity: hAboutCopyOpacity,
                transform: `translate3d(${(1 - hAboutCopyOpacity) * -24}px, 0, 0)`,
              }}
            >
              <p className="font-mono text-[10px] font-semibold tracking-[0.22em] text-[#ff3b1d] uppercase">
                01 / 06 · THE HUMAN
              </p>
              <h2 className="text-metallic mt-1.5 font-display text-4xl leading-[0.94] font-extrabold uppercase sm:text-6xl">
                I see problems differently.
              </h2>
            </div>
          )}
        </div>
      )}

      {/* ============================================================
          PROTOTYPE 02: VISION (0660) -> QUEUEFREE (Real Hospital Render)
      ============================================================ */}
      {activeId === "vision-to-queuefree" && (
        <div className="relative h-full w-full overflow-hidden bg-black">
          {/* Outgoing Vision Sanctuary */}
          <div
            className="absolute inset-0"
            style={{
              opacity: 1 - smoothstep(0.32, 0.72, p),
              transform: `scale(${vVisionScale}) translate3d(${-px * 0.4}px, ${-py * 0.3}px, 0)`,
            }}
          >
            <img
              src="/about-seq/frame_0660.webp"
              alt="Phase 10.2 Vision Sanctuary"
              className="h-full w-full object-cover"
            />
          </div>

          {/* Incoming QueueFree OPD Environment (Real Blender Render) */}
          <div
            className="absolute inset-0"
            style={{
              opacity: smoothstep(0.30, 0.72, p),
              transform: `scale(${vHospitalScale}) translate3d(${px * 0.4}px, ${py * 0.25}px, 0)`,
            }}
          >
            <img
              src="/previews/queuefree.webp"
              alt="QueueFree Technologies Blender Render"
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/25 to-black/50" />
          </div>

          {/* Motivated Temperature Grade (#FF3B1D warm -> #38BDF8 clinical cyan) */}
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "linear-gradient(120deg, rgba(56,189,248,0.16) 0%, transparent 45%, rgba(255,59,29,0.10) 100%)",
              opacity: vTempShift,
            }}
          />

          {/* Transforming I Beam: vertical vermilion portal rotates into horizontal patient routing corridor */}
          <div
            className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
            style={{
              width: `${Math.max(0.4, vBeamWidth)}vw`,
              height: `${Math.max(0.4, vBeamHeight)}svh`,
              background:
                vTempShift > 0.5
                  ? "rgba(56,189,248,0.85)"
                  : "rgba(255,59,29,0.85)",
              boxShadow:
                vTempShift > 0.5
                  ? "0 0 36px rgba(56,189,248,0.85)"
                  : "0 0 36px rgba(255,59,29,0.9)",
              opacity: Math.sin(clamp01((p - 0.12) / 0.76) * Math.PI) * 0.9,
              maxWidth: vDrive < 0.5 ? "4px" : "92vw",
              maxHeight: vDrive > 0.5 ? "3px" : "92svh",
            }}
          />

          {vVisionCopy > 0.01 && (
            <div
              className="site-container pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center text-center"
              style={{ opacity: vVisionCopy }}
            >
              <p className="font-mono text-[10px] font-semibold tracking-[0.24em] text-[#ff3b1d] uppercase">
                06 / 06 · THE VISION
              </p>
              <h2 className="mt-2 font-display text-4xl font-extrabold text-white uppercase [text-shadow:0_8px_32px_rgba(0,0,0,0.96)] sm:text-7xl">
                I want to build what matters.
              </h2>
            </div>
          )}

          {vQueueCopy > 0.01 && (
            <div
              className="site-container pointer-events-none absolute inset-x-0 bottom-20 z-20"
              style={{
                opacity: vQueueCopy,
                transform: `translate3d(0, ${(1 - vQueueCopy) * 20}px, 0)`,
              }}
            >
              <p className="font-mono text-[10px] font-semibold tracking-[0.22em] text-sky-400 uppercase">
                01 / FLAGSHIP STARTUP · LIVE ROUTING
              </p>
              <h2 className="mt-1.5 font-display text-4xl leading-[0.94] font-extrabold text-white uppercase sm:text-6xl">
                QueueFree Technologies
              </h2>
              <p className="mt-2 max-w-xl text-sm text-zinc-200 sm:text-base">
                The same beam becomes the real-time patient routing line connecting QR check-in to consultation.
              </p>
            </div>
          )}
        </div>
      )}

      {/* ============================================================
          PROTOTYPE 03: TURBOFANGUARD -> CLOSING I MONOGRAM
      ============================================================ */}
      {activeId === "turbine-to-monogram" && (
        <div className="relative h-full w-full overflow-hidden bg-[#040406]">
          {/* Real TurbofanGuard Mechanical Cutaway collapsing inward to center axis */}
          <div
            className="absolute inset-0"
            style={{
              clipPath: `inset(0 ${tClipX}% 0 ${tClipX}%)`,
              opacity: tTurbineOpacity,
              transform: `scale(${1 - tCollapse * 0.08}) translate3d(${px * 0.35}px, ${py * 0.25}px, 0)`,
            }}
          >
            <img
              src="/previews/turbofanguard.webp"
              alt="TurbofanGuard Blender Mechanical Cutaway"
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-black/50" />
          </div>

          {/* Closing Architectural Crossbars collapsing symmetrically into the I monogram */}
          <div
            className="pointer-events-none absolute top-[28%] left-1/2 h-[1px] -translate-x-1/2 bg-white/35"
            style={{ width: `${tBarHalfW * 2}vw`, opacity: tMonoReveal }}
          />
          <div
            className="pointer-events-none absolute bottom-[28%] left-1/2 h-[1px] -translate-x-1/2 bg-white/35"
            style={{ width: `${tBarHalfW * 2}vw`, opacity: tMonoReveal }}
          />

          {/* The Final Monumental Vermilion I Monogram */}
          <div
            className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-[#ff3b1d]"
            style={{
              width: `${3 + tCollapse * 9}px`,
              height: `${44 - (1 - tCollapse) * 18}svh`,
              opacity: smoothstep(0.18, 0.56, p),
              boxShadow: `0 0 ${24 + tCollapse * 32}px rgba(255,59,29,0.92)`,
            }}
          />

          {tTurbineCopy > 0.01 && (
            <div
              className="site-container pointer-events-none absolute inset-x-0 bottom-20 z-20"
              style={{ opacity: tTurbineCopy }}
            >
              <p className="font-mono text-[10px] font-semibold tracking-[0.22em] text-[#ff3b1d] uppercase">
                04 / PREDICTIVE MAINTENANCE · RUL
              </p>
              <h2 className="mt-1.5 font-display text-4xl font-extrabold text-white uppercase sm:text-6xl">
                TurbofanGuard
              </h2>
            </div>
          )}

          {/* Finale Identity Lockup */}
          {tMonoReveal > 0.01 && (
            <div
              className="site-container pointer-events-auto absolute inset-x-0 bottom-20 z-30 flex flex-col items-center text-center"
              style={{
                opacity: tMonoReveal,
                transform: `translate3d(0, ${(1 - tMonoReveal) * 20}px, 0)`,
              }}
            >
              <h2 className="font-display text-3xl font-extrabold tracking-tight text-white uppercase sm:text-6xl">
                ASH<span className="text-[#ff3b1d]">I</span>Q RAHMAN S.
              </h2>
              <p className="mt-2 font-mono text-[10px] tracking-[0.2em] text-zinc-300 uppercase">
                I QUESTION. I ENGINEER. I BUILD.
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                <Link
                  href="/production"
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#ff3b1d] px-4 py-2 font-mono text-[10px] font-semibold tracking-[0.12em] text-white uppercase hover:bg-[#ff563a]"
                >
                  <Compass size={12} />
                  Quick Explore
                </Link>
                <a
                  href={PORTFOLIO.identity.github}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded-full border border-white/25 bg-black/80 px-4 py-2 font-mono text-[10px] text-white uppercase hover:border-white"
                >
                  GitHub
                  <ArrowUpRight size={11} />
                </a>
                <a
                  href={PORTFOLIO.identity.linkedin}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded-full border border-white/25 bg-black/80 px-4 py-2 font-mono text-[10px] text-white uppercase hover:border-white"
                >
                  LinkedIn
                  <ArrowUpRight size={11} />
                </a>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Clean Single Scrubber */}
      <footer className="fixed inset-x-0 bottom-0 z-50 border-t border-white/10 bg-black/85 backdrop-blur-md">
        <div className="site-container flex flex-col gap-1.5 py-3 sm:flex-row sm:items-center sm:gap-4">
          <div className="flex flex-1 items-center gap-3">
            <span className="w-10 font-mono text-[10px] text-zinc-300">{Math.round(p * 100)}%</span>
            <input
              type="range"
              min={0}
              max={1000}
              value={Math.round(p * 1000)}
              aria-label={`Scrub ${current.title}`}
              onChange={(e) => {
                setPlaying(false);
                setP(Number(e.target.value) / 1000);
              }}
              className="h-1.5 w-full cursor-pointer accent-[#ff3b1d]"
            />
          </div>
          <p className="font-mono text-[9px] tracking-[0.12em] text-zinc-400 uppercase sm:max-w-md sm:text-right">
            {current.subtitle}
          </p>
        </div>
      </footer>
    </div>
  );
}
