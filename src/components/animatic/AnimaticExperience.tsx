"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Lenis from "lenis";
import gsap from "gsap";
import { ArrowUp, Pause, Play, RotateCcw, SkipForward } from "lucide-react";
import { PORTFOLIO } from "@/data/portfolio";
import {
  AnimaticWorldCanvas,
  type AnimaticState,
  type PerfMetrics,
} from "./AnimaticWorldCanvas";
import {
  QueueFreeIsometricCanvas,
  Turbofan3DScene,
} from "@/components/style-frames/StudioScenes";
import {
  ParityXSpatialScene,
  LoanTrackExplodedScene,
  ReadLipsSpatialScene,
  OrganBridgeTerrainScene,
  FoodBizSpatialTreeScene,
} from "@/components/style-frames/DomainScenes";
import { Playground } from "@/components/sections/Playground";

const ASHIQ_CHARS = ["A", "S", "H", "I", "Q"];
const PORTFOLIO_CHARS = ["P", "O", "R", "T", "F", "O", "L", "I", "O"];

const SCENES = [
  { id: "hero", act: "ACT I", label: "IDENTITY · HERO OPTION B", start: 0.0, end: 0.12 },
  { id: "mind", act: "ACT II", label: "THE ENGINEERING MIND", start: 0.12, end: 0.25 },
  { id: "queuefree", act: "ACT III · 01", label: "QUEUEFREE TECHNOLOGIES", start: 0.25, end: 0.34 },
  { id: "parityx", act: "ACT III · 02", label: "PARITYX ALIGNMENT", start: 0.34, end: 0.42 },
  { id: "loantrack", act: "ACT III · 03", label: "LOANTRACK OCR", start: 0.42, end: 0.50 },
  { id: "turbofan", act: "ACT III · 04", label: "TURBOFANGUARD 3D", start: 0.50, end: 0.58 },
  { id: "readlips", act: "ACT III · 05", label: "READLIPS LANDMARKS", start: 0.58, end: 0.65 },
  { id: "organbridge", act: "ACT III · 06", label: "ORGANBRIDGE CORRIDOR", start: 0.65, end: 0.72 },
  { id: "foodbiz", act: "ACT III · 07", label: "FOODBIZ AI TREE", start: 0.72, end: 0.79 },
  { id: "journey", act: "ACT IV", label: "HUMAN BEHIND SYSTEMS", start: 0.79, end: 0.86 },
  { id: "lab", act: "ACT V", label: "AI THAT / SHIPS LAB", start: 0.86, end: 0.93 },
  { id: "finale", act: "ACT VI", label: "THE FINALE", start: 0.93, end: 1.01 },
];

export function AnimaticExperience() {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const lenisRef = useRef<Lenis | null>(null);
  const introTlRef = useRef<gsap.core.Timeline | null>(null);

  const worldStateRef = useRef<AnimaticState>({
    progress: 0,
    heroReveal: 0,
    mouseX: 0,
    mouseY: 0,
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

  // Opening glyph refs
  const dotRef = useRef<HTMLDivElement | null>(null);
  const stemRef = useRef<HTMLDivElement | null>(null);
  const travelerRef = useRef<HTMLSpanElement | null>(null);
  const ashiqRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const portRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const wordmarkStageRef = useRef<HTMLDivElement | null>(null);
  const heroMarginsRef = useRef<HTMLDivElement | null>(null);

  // Continuous opening shot: DOT -> ! -> ASHIQ -> I -> PORTFOLIO -> Hero Option B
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
    const ashiqIX = ashiqI.getBoundingClientRect().left + ashiqI.getBoundingClientRect().width / 2 - cx;
    const portIX = portI.getBoundingClientRect().left + portI.getBoundingClientRect().width / 2 - cx;
    const targetRiseY = -window.innerHeight * 0.17;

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

  // Lenis + continuous scroll progress sync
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
      worldStateRef.current.progress = p;
      setProgress(p);
    };

    lenis.on("scroll", onScroll);
    window.addEventListener("scroll", onScroll, { passive: true });

    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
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

  // Independent Cinematic Playback Mode (~46s full tour)
  useEffect(() => {
    if (!autoPlay) return;
    let rafId = 0;
    let last = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const nextY = window.scrollY + (maxScroll / 46) * dt;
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

  const activeScene =
    SCENES.find((s) => progress >= s.start && progress < s.end) ?? SCENES[SCENES.length - 1];

  // Helper for smooth window visibility (entrance + resting state + exit)
  const sceneOpacity = (start: number, end: number) => {
    const span = end - start;
    const fadeIn = Math.min(1, Math.max(0, (progress - start) / (span * 0.22)));
    const fadeOut =
      end > 1.0 ? 1 : Math.min(1, Math.max(0, (end - progress) / (span * 0.2)));
    return fadeIn * fadeOut;
  };

  return (
    <div ref={trackRef} className="relative bg-black text-white">
      {/* Persistent Multi-Target WebGL World */}
      <AnimaticWorldCanvas stateRef={worldStateRef} onMetrics={setMetrics} />

      {/* Top Cinema Progress Hairline */}
      <div className="fixed inset-x-0 top-0 z-50 h-[2px] bg-white/10">
        <div
          className="h-full bg-[#ff3b1d]"
          style={{ width: `${Math.round(progress * 100)}%` }}
        />
      </div>

      {/* Development Performance & Animatic Control Overlay */}
      <aside
        aria-label="Animatic Playback and Performance Telemetry"
        className="fixed bottom-4 left-1/2 z-50 flex w-[94vw] max-w-3xl -translate-x-1/2 flex-wrap items-center justify-between gap-3 rounded-full border border-white/15 bg-black/90 px-4 py-2 font-mono text-[10px] tracking-[0.08em] uppercase shadow-2xl"
      >
        <div className="flex items-center gap-2 sm:gap-3">
          <span className="text-[#ff3b1d]">{activeScene.act}</span>
          <span className="hidden text-zinc-300 sm:inline">{activeScene.label}</span>
          <span className="text-zinc-500">{Math.round(progress * 100)}%</span>
        </div>

        {/* Measured Live Telemetry */}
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

        {/* Playback Controls */}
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
            aria-label="Restart animatic"
            className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-white/20 text-zinc-300 hover:border-white"
          >
            <RotateCcw size={10} />
          </button>
        </div>
      </aside>

      {/* Scroll Track (1100svh continuous stage) */}
      <div className="relative h-[1100svh] w-full">
        <div className="sticky top-0 flex h-[100svh] w-full items-center justify-center overflow-hidden">
          {/* ACT I — Continuous Opening Shot & Hero Option B */}
          <div
            className="pointer-events-none absolute inset-0 z-[2] flex items-center justify-center"
            style={{ opacity: Math.max(0, 1 - progress * 9.5) }}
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

          {/* Hero Option B Split Bottom Margins with clean dark legibility matte */}
          <div
            ref={heroMarginsRef}
            className="site-container pointer-events-none absolute inset-x-0 bottom-0 z-[10] flex flex-col justify-between gap-4 bg-gradient-to-t from-black via-black/90 to-transparent pt-16 pb-16 opacity-0 sm:flex-row sm:items-end"
            style={{
              opacity: introDone ? Math.max(0, 1 - progress * 9.5) : undefined,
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

          {/* ACT II — Engineering Mind (Overlaying the live morphed 3D Neural Network) */}
          {progress > 0.10 && progress < 0.27 && (
            <div
              className="site-container relative z-[10] flex flex-col justify-center"
              style={{ opacity: sceneOpacity(0.11, 0.26) }}
            >
              <div className="max-w-lg rounded-[6px] border border-white/[0.1] bg-black/70 p-6 sm:p-8">
                <p className="font-mono text-[10px] tracking-[0.18em] text-[#ff3b1d] uppercase">
                  ACT II // THE ENGINEERING MIND
                </p>
                <h2 className="text-metallic mt-2 font-display text-4xl font-extrabold sm:text-5xl">
                  Intro
                </h2>
                <p className="mt-4 text-sm leading-relaxed text-zinc-200 sm:text-base">
                  {PORTFOLIO.intro.statement}
                </p>
              </div>
            </div>
          )}

          {/* ACT III — 7 Continuous Engineering Demonstrations */}
          {progress >= 0.24 && progress < 0.80 && (
            <div className="site-container relative z-[10] flex h-[76svh] flex-col justify-center">
              {progress < 0.34 && (
                <div className="flex h-full flex-col" style={{ opacity: sceneOpacity(0.24, 0.34) }}>
                  <p className="mb-2 font-mono text-[10px] tracking-[0.16em] text-[#ff3b1d] uppercase">
                    01 / 07 · QUEUEFREE TECHNOLOGIES (ILLUSTRATIVE)
                  </p>
                  <div className="flex-1 overflow-hidden rounded-[8px] border border-white/[0.12] bg-black/80">
                    <QueueFreeIsometricCanvas />
                  </div>
                </div>
              )}
              {progress >= 0.34 && progress < 0.42 && (
                <div className="flex h-full flex-col" style={{ opacity: sceneOpacity(0.34, 0.42) }}>
                  <p className="mb-2 font-mono text-[10px] tracking-[0.16em] text-[#ff3b1d] uppercase">
                    02 / 07 · PARITYX BILINGUAL ALIGNMENT (ILLUSTRATIVE)
                  </p>
                  <div className="flex-1 overflow-hidden rounded-[8px] border border-white/[0.12] bg-black/80">
                    <ParityXSpatialScene />
                  </div>
                </div>
              )}
              {progress >= 0.42 && progress < 0.50 && (
                <div className="flex h-full flex-col" style={{ opacity: sceneOpacity(0.42, 0.50) }}>
                  <p className="mb-2 font-mono text-[10px] tracking-[0.16em] text-[#ff3b1d] uppercase">
                    03 / 07 · LOANTRACK EXPLODED OCR (ILLUSTRATIVE)
                  </p>
                  <div className="flex-1 overflow-hidden rounded-[8px] border border-white/[0.12] bg-black/80">
                    <LoanTrackExplodedScene />
                  </div>
                </div>
              )}
              {progress >= 0.50 && progress < 0.58 && (
                <div className="flex h-full flex-col" style={{ opacity: sceneOpacity(0.50, 0.58) }}>
                  <p className="mb-2 font-mono text-[10px] tracking-[0.16em] text-[#ff3b1d] uppercase">
                    04 / 07 · TURBOFANGUARD 3D CUTAWAY (NASA C-MAPSS)
                  </p>
                  <div className="flex-1 overflow-hidden rounded-[8px] border border-white/[0.12] bg-black/80">
                    <Turbofan3DScene />
                  </div>
                </div>
              )}
              {progress >= 0.58 && progress < 0.65 && (
                <div className="flex h-full flex-col" style={{ opacity: sceneOpacity(0.58, 0.65) }}>
                  <p className="mb-2 font-mono text-[10px] tracking-[0.16em] text-[#ff3b1d] uppercase">
                    05 / 07 · READLIPS LANDMARK MESH (ILLUSTRATIVE)
                  </p>
                  <div className="flex-1 overflow-hidden rounded-[8px] border border-white/[0.12] bg-black/80">
                    <ReadLipsSpatialScene />
                  </div>
                </div>
              )}
              {progress >= 0.65 && progress < 0.72 && (
                <div className="flex h-full flex-col" style={{ opacity: sceneOpacity(0.65, 0.72) }}>
                  <p className="mb-2 font-mono text-[10px] tracking-[0.16em] text-[#ff3b1d] uppercase">
                    06 / 07 · ORGANBRIDGE TRANSPORT CORRIDOR (ILLUSTRATIVE)
                  </p>
                  <div className="flex-1 overflow-hidden rounded-[8px] border border-white/[0.12] bg-black/80">
                    <OrganBridgeTerrainScene />
                  </div>
                </div>
              )}
              {progress >= 0.72 && progress < 0.80 && (
                <div className="flex h-full flex-col" style={{ opacity: sceneOpacity(0.72, 0.80) }}>
                  <p className="mb-2 font-mono text-[10px] tracking-[0.16em] text-[#ff3b1d] uppercase">
                    07 / 07 · FOODBIZ AI DECISION TREE (ILLUSTRATIVE)
                  </p>
                  <div className="flex-1 overflow-hidden rounded-[8px] border border-white/[0.12] bg-black/80">
                    <FoodBizSpatialTreeScene />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ACT IV — Education & Journey */}
          {progress >= 0.79 && progress < 0.87 && (
            <div
              className="site-container relative z-[10]"
              style={{ opacity: sceneOpacity(0.79, 0.87) }}
            >
              <p className="mb-4 font-mono text-[10px] tracking-[0.16em] text-[#ff3b1d] uppercase">
                ACT IV // THE HUMAN BEHIND THE SYSTEMS
              </p>
              <div className="border-t border-white/[0.14] bg-black/75">
                {PORTFOLIO.journey.items.map((j) => (
                  <div
                    key={`${j.period}-${j.org}`}
                    className="grid grid-cols-1 gap-2 border-b border-white/[0.1] px-4 py-3.5 md:grid-cols-12"
                  >
                    <span className="font-mono text-[10px] text-zinc-500 md:col-span-3">
                      {j.period}
                    </span>
                    <span className="font-display text-sm font-bold text-white md:col-span-4">
                      {j.role}
                    </span>
                    <span className="font-mono text-[11px] text-[#ff3b1d] md:col-span-5">
                      {j.org}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ACT V — Interactive Laboratory */}
          {progress >= 0.86 && progress < 0.94 && (
            <div
              className="site-container relative z-[10] max-h-[84svh] overflow-hidden"
              style={{ opacity: sceneOpacity(0.86, 0.94) }}
            >
              <Playground />
            </div>
          )}

          {/* ACT VI — The Finale (Over converged Orbital Horizon particles) */}
          {progress >= 0.93 && (
            <div
              className="site-container relative z-[10] flex flex-col items-start justify-center"
              style={{ opacity: sceneOpacity(0.93, 1.05) }}
            >
              <p className="mb-3 font-mono text-[10px] tracking-[0.18em] text-[#ff3b1d] uppercase">
                ACT VI // THE FINALE
              </p>
              <h2 className="text-metallic font-display text-[clamp(2.8rem,7vw,6.2rem)] leading-[0.88] font-extrabold tracking-[-0.045em] uppercase">
                LET&apos;S BUILD
                <br />
                WHAT&apos;S NEXT.
              </h2>
              <div className="mt-6 flex flex-wrap items-center gap-4 font-mono text-xs text-zinc-300">
                <a
                  href={`mailto:${PORTFOLIO.identity.email}`}
                  className="rounded-full bg-[#ff3b1d] px-5 py-2.5 text-white hover:bg-[#ff563a]"
                >
                  {PORTFOLIO.identity.email}
                </a>
                <a href={PORTFOLIO.identity.github} target="_blank" rel="noopener noreferrer" className="hover:text-[#ff3b1d]">
                  GitHub ↗
                </a>
                <a href={PORTFOLIO.identity.linkedin} target="_blank" rel="noopener noreferrer" className="hover:text-[#ff3b1d]">
                  LinkedIn ↗
                </a>
                <a href={PORTFOLIO.identity.companyUrl} target="_blank" rel="noopener noreferrer" className="hover:text-[#ff3b1d]">
                  QueueFree ↗
                </a>
                <button
                  type="button"
                  onClick={() => lenisRef.current?.scrollTo(0, { duration: 1.5 })}
                  className="inline-flex items-center gap-1 text-zinc-400 hover:text-white"
                >
                  Back to top <ArrowUp size={13} />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
