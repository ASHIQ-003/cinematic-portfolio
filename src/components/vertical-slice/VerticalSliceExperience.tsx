"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Lenis from "lenis";
import gsap from "gsap";
import { ArrowUpRight, Pause, Play, RotateCcw, SkipForward } from "lucide-react";
import { PORTFOLIO } from "@/data/portfolio";
import {
  AnimaticWorldCanvas,
  type AnimaticState,
  type PerfMetrics,
} from "@/components/animatic/AnimaticWorldCanvas";
import { QueueFree3DScene } from "./QueueFree3DScene";
import { TurbofanPBRScene } from "./TurbofanPBRScene";

const ASHIQ_CHARS = ["A", "S", "H", "I", "Q"];
const PORTFOLIO_CHARS = ["P", "O", "R", "T", "F", "O", "L", "I", "O"];

const SLICE_ACTS = [
  { act: "ACT I", label: "CINEMATIC HERO · OPTION B", start: 0.0, end: 0.22 },
  { act: "ACT II", label: "THE ENGINEERING MIND · NEURAL MORPH", start: 0.22, end: 0.44 },
  { act: "ACT III · 01", label: "QUEUEFREE · 3D HOSPITAL OPD", start: 0.44, end: 0.72 },
  { act: "ACT III · 02", label: "TURBOFANGUARD · 3D PBR CUTAWAY", start: 0.72, end: 1.01 },
];

export function VerticalSliceExperience() {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const lenisRef = useRef<Lenis | null>(null);
  const introTlRef = useRef<gsap.core.Timeline | null>(null);

  const worldStateRef = useRef<AnimaticState>({
    progress: 0,
    heroReveal: 0,
    mouseX: 99,
    mouseY: 99,
  });

  const [progress, setProgress] = useState(0);
  const [introDone, setIntroDone] = useState(false);
  const [autoPlay, setAutoPlay] = useState(false);
  const [metrics, setMetrics] = useState<PerfMetrics>({
    fps: 0,
    frameMs: 0,
    drawCalls: 0,
    particles: 0,
  });

  const dotRef = useRef<HTMLDivElement | null>(null);
  const stemRef = useRef<HTMLDivElement | null>(null);
  const travelerRef = useRef<HTMLSpanElement | null>(null);
  const ashiqRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const portRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const wordmarkStageRef = useRef<HTMLDivElement | null>(null);
  const heroMarginsRef = useRef<HTMLDivElement | null>(null);

  // Opening Sequence: DOT -> ! -> ASHIQ -> I -> PORTFOLIO -> Hero Option B
  useEffect(() => {
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const ashiqEls = ashiqRefs.current.filter(Boolean) as HTMLSpanElement[];
    const portEls = portRefs.current.filter(Boolean) as HTMLSpanElement[];
    const ashiqI = ashiqRefs.current[3];
    const portI = portRefs.current[7];
    const traveler = travelerRef.current;

    if (!ashiqI || !portI || !traveler || !wordmarkStageRef.current) return;

    if (prefersReduced) {
      gsap.set(portEls, { opacity: 1, yPercent: 0 });
      gsap.set(wordmarkStageRef.current, { y: -window.innerHeight * 0.16 });
      gsap.set(heroMarginsRef.current, { opacity: 1, y: 0 });
      worldStateRef.current.heroReveal = 1;
      setIntroDone(true);
      return;
    }

    const cx = window.innerWidth / 2;
    const ashiqIX =
      ashiqI.getBoundingClientRect().left + ashiqI.getBoundingClientRect().width / 2 - cx;
    const portIX =
      portI.getBoundingClientRect().left + portI.getBoundingClientRect().width / 2 - cx;
    const targetRiseY =
      window.innerWidth < 640 ? -window.innerHeight * 0.22 : -window.innerHeight * 0.17;

    const ashiqOthers = ashiqEls.filter((_, i) => i !== 3);
    const portOthers = portEls.filter((_, i) => i !== 7);

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        onComplete: () => setIntroDone(true),
      });
      introTlRef.current = tl;

      tl.fromTo(
        dotRef.current,
        { scale: 0, opacity: 0, y: -12 },
        { scale: 1, opacity: 1, y: 0, duration: 0.28, ease: "back.out(2)" }
      )
        .fromTo(
          stemRef.current,
          { scaleY: 0, opacity: 0, rotate: -9, transformOrigin: "bottom center" },
          { scaleY: 1, opacity: 1, rotate: -9, duration: 0.28, ease: "expo.out" }
        )
        .to(dotRef.current, { scale: 0, opacity: 0, duration: 0.18, ease: "power2.in" })
        .to(
          stemRef.current,
          { rotate: 0, x: ashiqIX, scaleY: 1.05, duration: 0.34, ease: "expo.inOut" },
          "<"
        )
        .set(traveler, { x: ashiqIX, opacity: 1 })
        .set(stemRef.current, { opacity: 0 })
        .fromTo(
          ashiqOthers,
          { yPercent: 105, opacity: 0 },
          { yPercent: 0, opacity: 1, duration: 0.38, stagger: 0.03, ease: "expo.out" },
          "-=0.04"
        )
        .to({}, { duration: 0.22 })
        .to(ashiqOthers, {
          yPercent: -105,
          opacity: 0,
          duration: 0.32,
          stagger: 0.02,
          ease: "expo.in",
        })
        .to(traveler, { x: portIX, duration: 0.42, ease: "expo.inOut" }, "-=0.1")
        .fromTo(
          portOthers,
          { yPercent: 105, opacity: 0 },
          { yPercent: 0, opacity: 1, duration: 0.44, stagger: 0.022, ease: "expo.out" },
          "-=0.18"
        )
        .set(portI, { opacity: 1 })
        .set(traveler, { opacity: 0 })
        .to(
          wordmarkStageRef.current,
          { y: targetRiseY, duration: 1.0, ease: "power3.inOut" },
          "+=0.12"
        )
        .fromTo(
          worldStateRef.current,
          { heroReveal: 0 },
          { heroReveal: 1, duration: 1.8, ease: "power2.out" },
          "<+=0.05"
        )
        .fromTo(
          heroMarginsRef.current,
          { y: 18, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.65, ease: "power3.out" },
          "-=0.95"
        );
    }, trackRef);

    return () => ctx.revert();
  }, []);

  // Scroll + Pointer Sync (remap 0..1 of vertical slice -> WorldCanvas progress 0..0.42 so Hero->Neural->QueueFree/Turbine stays cohesive)
  useEffect(() => {
    const lenis = new Lenis({
      lerp: 0.11,
      smoothWheel: true,
      wheelMultiplier: 1.05,
    });
    lenisRef.current = lenis;

    const onScroll = () => {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const p = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      setProgress(p);
      // Map Act I (0..0.22) & Act II (0.22..0.44) cleanly into WorldCanvas progress (0..0.38)
      worldStateRef.current.progress = Math.min(0.38, p * 0.86);
    };

    lenis.on("scroll", onScroll);
    window.addEventListener("scroll", onScroll, { passive: true });

    let rafId = 0;
    const raf = (t: number) => {
      lenis.raf(t);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      worldStateRef.current.mouseX = (e.clientX / window.innerWidth) * 2 - 1;
      worldStateRef.current.mouseY = -((e.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener("pointermove", onMove, { passive: true });

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointermove", onMove);
      lenis.destroy();
    };
  }, []);

  // Autonomous Vertical Slice Playback (~28s)
  useEffect(() => {
    if (!autoPlay) return;
    let rafId = 0;
    let last = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const nextY = window.scrollY + (maxScroll / 28) * dt;
      if (nextY >= maxScroll) {
        window.scrollTo(0, maxScroll);
        setAutoPlay(false);
        return;
      }
      window.scrollTo(0, nextY);
      rafId = requestAnimationFrame(step);
    };
    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [autoPlay]);

  const handleSkipIntro = useCallback(() => {
    introTlRef.current?.progress(1);
    setIntroDone(true);
  }, []);

  const handleRestart = useCallback(() => {
    setAutoPlay(false);
    window.scrollTo(0, 0);
    introTlRef.current?.restart();
    setIntroDone(false);
  }, []);

  const activeAct =
    SLICE_ACTS.find((a) => progress >= a.start && progress < a.end) ??
    SLICE_ACTS[SLICE_ACTS.length - 1];

  const actOpacity = (start: number, end: number) => {
    const span = end - start;
    const fIn = Math.min(1, Math.max(0, (progress - start) / (span * 0.18)));
    const fOut =
      end > 1.0 ? 1 : Math.min(1, Math.max(0, (end - progress) / (span * 0.16)));
    return fIn * fOut;
  };

  const turbofanPush = Math.min(1, Math.max(0, (progress - 0.72) / 0.28));

  return (
    <div ref={trackRef} className="relative bg-black text-white">
      {/* Persistent World Canvas (z-[2] in front of background PORTFOLIO wordmark so portrait occludes it) */}
      <div
        className="pointer-events-none fixed inset-0 z-[2] transition-opacity duration-500"
        style={{ opacity: progress < 0.48 ? 1 : 0.08 }}
      >
        <AnimaticWorldCanvas stateRef={worldStateRef} onMetrics={setMetrics} />
      </div>

      {/* Top Cinema Progress Line */}
      <div className="fixed inset-x-0 top-0 z-50 h-[2px] bg-white/10">
        <div
          className="h-full bg-[#ff3b1d]"
          style={{ width: `${Math.round(progress * 100)}%` }}
        />
      </div>

      {/* Vertical Slice Telemetry & Playback HUD */}
      <aside
        aria-label="Vertical Slice Performance Telemetry"
        className="fixed bottom-4 left-1/2 z-50 flex w-[94vw] max-w-3xl -translate-x-1/2 flex-wrap items-center justify-between gap-2 rounded-full border border-white/15 bg-black/92 px-4 py-2 font-mono text-[10px] tracking-[0.08em] uppercase shadow-2xl"
      >
        <div className="flex items-center gap-2 sm:gap-3">
          <span className="text-[#ff3b1d]">{activeAct.act}</span>
          <span className="hidden text-zinc-300 sm:inline">{activeAct.label}</span>
          <span className="text-zinc-500">{Math.round(progress * 100)}%</span>
        </div>

        <div className="flex items-center gap-3 text-zinc-400">
          <span>
            FPS <strong className="text-white">{metrics.fps || "--"}</strong>
          </span>
          <span>
            MS <strong className="text-white">{metrics.frameMs || "--"}</strong>
          </span>
          <span className="hidden sm:inline">
            DRAW <strong className="text-white">{metrics.drawCalls}</strong>
          </span>
          <span className="hidden md:inline">
            PTS <strong className="text-white">{metrics.particles.toLocaleString()}</strong>
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {!introDone && (
            <button
              type="button"
              onClick={handleSkipIntro}
              className="inline-flex items-center gap-1 rounded-full border border-white/20 px-2.5 py-1 text-zinc-200 hover:border-[#ff3b1d] hover:text-[#ff3b1d]"
            >
              <SkipForward size={10} />
              Skip
            </button>
          )}
          <button
            type="button"
            onClick={() => setAutoPlay((p) => !p)}
            className="inline-flex items-center gap-1 rounded-full bg-[#ff3b1d] px-3 py-1 text-white hover:bg-[#ff563a]"
          >
            {autoPlay ? <Pause size={10} /> : <Play size={10} />}
            {autoPlay ? "Pause" : "Play"}
          </button>
          <button
            type="button"
            onClick={handleRestart}
            aria-label="Restart vertical slice"
            className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-white/20 text-zinc-300 hover:border-white"
          >
            <RotateCcw size={10} />
          </button>
        </div>
      </aside>

      {/* ACT I — Continuous Opening Shot & Hero Option B (Fixed z-[1] BEHIND portrait z-[2]) */}
      <div
        className="pointer-events-none fixed inset-0 z-[1] flex items-center justify-center"
        style={{ opacity: Math.max(0, 1 - progress * 5.2) }}
      >
        <div ref={wordmarkStageRef} className="relative flex items-center justify-center">
          <div
            ref={stemRef}
            className="absolute bottom-[calc(50%+6px)] h-12 w-[12px] rounded-[2px] bg-white opacity-0 md:h-16 md:w-[15px]"
          />
          <div
            ref={dotRef}
            className="absolute h-3.5 w-3.5 rounded-full bg-white opacity-0 md:h-4 md:w-4"
          />
          <span
            ref={travelerRef}
            className="text-metallic absolute font-display text-[clamp(3.2rem,14.5vw,13rem)] leading-none font-extrabold tracking-[-0.05em] uppercase opacity-0"
          >
            I
          </span>
          <div className="flex overflow-hidden py-1">
            {ASHIQ_CHARS.map((ch, i) => (
              <span
                key={`a-${i}`}
                ref={(el) => {
                  ashiqRefs.current[i] = el;
                }}
                className="text-metallic inline-block font-display text-[clamp(3.2rem,14.5vw,13rem)] leading-none font-extrabold tracking-[-0.05em] uppercase opacity-0"
              >
                {ch}
              </span>
            ))}
          </div>
          <div className="absolute flex overflow-hidden py-1">
            {PORTFOLIO_CHARS.map((ch, i) => (
              <span
                key={`p-${i}`}
                ref={(el) => {
                  portRefs.current[i] = el;
                }}
                className="text-metallic inline-block font-display text-[clamp(3.2rem,14.5vw,13rem)] leading-none font-extrabold tracking-[-0.05em] uppercase opacity-0"
              >
                {ch}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Scroll Track (520svh) */}
      <div className="relative h-[520svh] w-full">
        <div className="sticky top-0 z-[10] flex h-[100svh] w-full items-center justify-center overflow-hidden">

          {/* Hero Option B Clean Split Margins (positioned cleanly above bottom Telemetry HUD) */}
          <div
            ref={heroMarginsRef}
            className="site-container pointer-events-none absolute inset-x-0 bottom-0 z-[30] flex flex-col justify-between gap-3 bg-gradient-to-t from-black via-black/95 to-transparent pt-14 pb-28 opacity-0 sm:flex-row sm:items-end sm:pb-20"
            style={{
              opacity: introDone ? Math.max(0, 1 - progress * 5.2) : undefined,
            }}
          >
            <div>
              <h1 className="font-display text-2xl leading-none font-extrabold tracking-tight text-white uppercase sm:text-4xl">
                ASHIQ RAHMAN S.
              </h1>
              <p className="mt-1.5 font-mono text-[10px] tracking-[0.14em] text-[#ff3b1d] uppercase">
                Founder &amp; CTO · QueueFree Technologies
              </p>
            </div>
            <p className="font-mono text-[10px] leading-relaxed tracking-[0.08em] text-zinc-300 uppercase sm:text-right">
              AI/ML Engineer · Software Developer
              <br />
              HITS Chennai · 2024–2028
            </p>
          </div>

          {/* ACT II — Engineering Mind (Left editorial clear of right 3D Neural Manifold) */}
          {progress > 0.18 && progress < 0.46 && (
            <div
              className="site-container relative z-[10] flex items-center"
              style={{ opacity: actOpacity(0.18, 0.46) }}
            >
              <div className="max-w-md rounded-[6px] border border-white/[0.12] bg-black/94 p-6 sm:p-8">
                <p className="font-mono text-[10px] tracking-[0.18em] text-[#ff3b1d] uppercase">
                  ACT II // THE ENGINEERING MIND
                </p>
                <h2 className="text-metallic mt-2 font-display text-4xl font-extrabold sm:text-5xl">
                  Intro
                </h2>
                <p className="mt-4 text-sm leading-relaxed text-zinc-200 sm:text-base">
                  {PORTFOLIO.intro.statement}
                </p>
                <div className="mt-5 flex flex-wrap gap-2">
                  {PORTFOLIO.stack.rowOne.slice(0, 6).map((s) => (
                    <span
                      key={s}
                      className="rounded border border-white/15 bg-[#09090b] px-2.5 py-1 font-mono text-[10px] text-zinc-300 uppercase"
                    >
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ACT III · 01 — QueueFree 3D Architectural Hospital OPD Environment */}
          {progress >= 0.43 && progress < 0.74 && (
            <div
              className="relative z-[10] h-[100svh] w-full"
              style={{ opacity: actOpacity(0.43, 0.74) }}
            >
              <QueueFree3DScene />

              {/* Editorial Overlay (Top-Left, completely clear of 3D floorplan) */}
              <div className="site-container pointer-events-none absolute inset-x-0 top-8 flex flex-col justify-between gap-4 sm:top-12 sm:flex-row sm:items-start">
                <div className="max-w-md rounded-[6px] border border-white/[0.1] bg-black/80 p-5">
                  <p className="font-mono text-[10px] tracking-[0.16em] text-[#ff3b1d] uppercase">
                    01 / 07 · QUEUEFREE TECHNOLOGIES (ILLUSTRATIVE 3D)
                  </p>
                  <h2 className="mt-1.5 font-display text-2xl font-extrabold uppercase sm:text-3xl">
                    Hospital OPD Flow
                  </h2>
                  <p className="mt-2 text-xs leading-relaxed text-zinc-300 sm:text-sm">
                    Live digital queue infrastructure: QR check-in kiosk, waiting lounge, and 1-tap doctor bay routing with English, Tamil &amp; Hindi browser tracking.
                  </p>
                </div>

                <a
                  href={PORTFOLIO.identity.companyUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="pointer-events-auto inline-flex w-fit items-center gap-1.5 rounded-full bg-[#ff3b1d] px-4 py-2 font-mono text-[10px] font-medium tracking-[0.1em] text-white uppercase hover:bg-[#ff563a]"
                >
                  queuefreehealth.com
                  <ArrowUpRight size={13} />
                </a>
              </div>
            </div>
          )}

          {/* ACT III · 02 — TurbofanGuard 3D PBR Mechanical Cutaway */}
          {progress >= 0.71 && (
            <div
              className="relative z-[10] h-[100svh] w-full"
              style={{ opacity: actOpacity(0.71, 1.05) }}
            >
              <TurbofanPBRScene cameraProgress={turbofanPush} />

              <div className="site-container pointer-events-none absolute inset-x-0 top-8 flex flex-col justify-between gap-4 sm:top-12 sm:flex-row sm:items-start">
                <div className="max-w-md rounded-[6px] border border-white/[0.1] bg-black/80 p-5">
                  <p className="font-mono text-[10px] tracking-[0.16em] text-[#ff3b1d] uppercase">
                    04 / 07 · TURBOFANGUARD (3D PBR CUTAWAY)
                  </p>
                  <h2 className="mt-1.5 font-display text-2xl font-extrabold uppercase sm:text-3xl">
                    Axial Propulsion &amp; RUL
                  </h2>
                  <p className="mt-2 text-xs leading-relaxed text-zinc-300 sm:text-sm">
                    Multi-stage compressor, glowing annular combustor, and turbine stages modeled for NASA C-MAPSS remaining useful life estimation &amp; uncertainty quantification.
                  </p>
                </div>

                <span className="w-fit rounded border border-white/15 bg-black/80 px-3 py-1.5 font-mono text-[10px] tracking-[0.1em] text-zinc-300 uppercase">
                  FAN · LPC · HPC · COMBUSTOR · HPT · LPT
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
