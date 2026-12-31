"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Lenis from "lenis";
import gsap from "gsap";
import {
  ArrowUp,
  ArrowUpRight,
  Check,
  Compass,
  Copy,
  Film,
  Layers,
  Pause,
  SkipForward,
  X,
} from "lucide-react";
import { PORTFOLIO } from "@/data/portfolio";
import {
  AnimaticWorldCanvas,
  type AnimaticState,
} from "@/components/animatic/AnimaticWorldCanvas";
import { QueueFree3DScene } from "@/components/vertical-slice/QueueFree3DScene";
import { TurbofanPBRScene } from "@/components/vertical-slice/TurbofanPBRScene";
import { Playground } from "@/components/sections/Playground";
import { ProjectTelemetryPanel } from "./ProjectTelemetryPanel";
import {
  FoodBizStage,
  LoanTrackStage,
  OrganBridgeStage,
  ParityXStage,
  ReadLipsStage,
} from "./ProjectVisualStages";

const ASHIQ_CHARS = ["A", "S", "H", "I", "Q"];
const PORTFOLIO_CHARS = ["P", "O", "R", "T", "F", "O", "L", "I", "O"];

export function ProductionPortfolio() {
  const lenisRef = useRef<Lenis | null>(null);
  const introTlRef = useRef<gsap.core.Timeline | null>(null);
  const heroTrackRef = useRef<HTMLDivElement | null>(null);

  const worldStateRef = useRef<AnimaticState>({
    progress: 0,
    heroReveal: 0,
    mouseX: 99,
    mouseY: 99,
  });

  const [introDone, setIntroDone] = useState(false);
  const [heroProgress, setHeroProgress] = useState(0);
  const [globalProgress, setGlobalProgress] = useState(0);
  const [quickExploreOpen, setQuickExploreOpen] = useState(false);
  const [autoPlay, setAutoPlay] = useState(false);
  const [copied, setCopied] = useState(false);

  const dotRef = useRef<HTMLDivElement | null>(null);
  const stemRef = useRef<HTMLDivElement | null>(null);
  const travelerRef = useRef<HTMLSpanElement | null>(null);
  const ashiqRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const portRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const wordmarkStageRef = useRef<HTMLDivElement | null>(null);
  const heroMarginsRef = useRef<HTMLDivElement | null>(null);

  // ACT I Opening Sequence: DOT -> ! -> ASHIQ -> I -> PORTFOLIO -> Hero Option B
  useEffect(() => {
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const ashiqEls = ashiqRefs.current.filter(Boolean) as HTMLSpanElement[];
    const portEls = portRefs.current.filter(Boolean) as HTMLSpanElement[];
    const ashiqI = ashiqRefs.current[3];
    const portI = portRefs.current[7];
    const traveler = travelerRef.current;

    if (!ashiqI || !portI || !traveler || !wordmarkStageRef.current) return;

    const targetRiseY =
      window.innerWidth < 640 ? -window.innerHeight * 0.22 : -window.innerHeight * 0.17;

    if (prefersReduced) {
      gsap.set(portEls, { opacity: 1, yPercent: 0 });
      gsap.set(wordmarkStageRef.current, { y: targetRiseY });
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
        { scale: 1, opacity: 1, y: 0, duration: 0.26, ease: "back.out(2)" }
      )
        .fromTo(
          stemRef.current,
          { scaleY: 0, opacity: 0, rotate: -9, transformOrigin: "bottom center" },
          { scaleY: 1, opacity: 1, rotate: -9, duration: 0.26, ease: "expo.out" }
        )
        .to(dotRef.current, { scale: 0, opacity: 0, duration: 0.16, ease: "power2.in" })
        .to(
          stemRef.current,
          { rotate: 0, x: ashiqIX, scaleY: 1.05, duration: 0.32, ease: "expo.inOut" },
          "<"
        )
        .set(traveler, { x: ashiqIX, opacity: 1 })
        .set(stemRef.current, { opacity: 0 })
        .fromTo(
          ashiqOthers,
          { yPercent: 105, opacity: 0 },
          { yPercent: 0, opacity: 1, duration: 0.36, stagger: 0.03, ease: "expo.out" },
          "-=0.04"
        )
        .to({}, { duration: 0.2 })
        .to(ashiqOthers, {
          yPercent: -105,
          opacity: 0,
          duration: 0.3,
          stagger: 0.02,
          ease: "expo.in",
        })
        .to(traveler, { x: portIX, duration: 0.4, ease: "expo.inOut" }, "-=0.1")
        .fromTo(
          portOthers,
          { yPercent: 105, opacity: 0 },
          { yPercent: 0, opacity: 1, duration: 0.42, stagger: 0.02, ease: "expo.out" },
          "-=0.18"
        )
        .set(portI, { opacity: 1 })
        .set(traveler, { opacity: 0 })
        .to(
          wordmarkStageRef.current,
          { y: targetRiseY, duration: 0.95, ease: "power3.inOut" },
          "+=0.1"
        )
        .fromTo(
          worldStateRef.current,
          { heroReveal: 0 },
          { heroReveal: 1, duration: 1.65, ease: "power2.out" },
          "<+=0.05"
        )
        .fromTo(
          heroMarginsRef.current,
          { y: 18, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.6, ease: "power3.out" },
          "-=0.85"
        );
    }, heroTrackRef);

    return () => ctx.revert();
  }, []);

  // Lenis Smooth Scroll + Persistent World Sync
  useEffect(() => {
    const lenis = new Lenis({
      lerp: 0.1,
      smoothWheel: true,
      wheelMultiplier: 1.0,
    });
    lenisRef.current = lenis;

    const onScroll = () => {
      const y = window.scrollY;
      const maxDoc = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      setGlobalProgress(Math.min(1, Math.max(0, y / maxDoc)));

      const heroEl = heroTrackRef.current;
      if (heroEl) {
        const heroSpan = Math.max(1, heroEl.offsetHeight - window.innerHeight);
        const hp = Math.min(1, Math.max(0, y / heroSpan));
        setHeroProgress(hp);

        // Map Hero+Neural track (0..1) -> WorldCanvas progress (0..0.31) so Neural Manifold stays at peak visibility alongside Intro
        if (y <= heroEl.offsetHeight - window.innerHeight * 0.15) {
          worldStateRef.current.progress = Math.min(0.31, hp * 0.36);
        } else {
          worldStateRef.current.progress = 0.56;
        }
      }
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

  // Autonomous Cinematic Film Playback
  useEffect(() => {
    if (!autoPlay) return;
    let rafId = 0;
    let last = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const maxDoc = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const nextY = window.scrollY + (maxDoc / 64) * dt;
      if (nextY >= maxDoc) {
        window.scrollTo(0, maxDoc);
        setAutoPlay(false);
        return;
      }
      window.scrollTo(0, nextY);
      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [autoPlay]);

  const scrollToTarget = useCallback((selectorOrTop: string | number) => {
    setAutoPlay(false);
    setQuickExploreOpen(false);
    if (typeof selectorOrTop === "number") {
      lenisRef.current?.scrollTo(selectorOrTop, { duration: 1.1 });
      return;
    }
    const el = document.querySelector(selectorOrTop);
    if (el) {
      lenisRef.current?.scrollTo(el as HTMLElement, { offset: -64, duration: 1.1 });
    }
  }, []);

  const handleSkipIntro = useCallback(() => {
    introTlRef.current?.progress(1);
    setIntroDone(true);
  }, []);

  const handleCopyEmail = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(PORTFOLIO.identity.email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  }, []);

  const renderProjectStage = (visualType: (typeof PORTFOLIO.projects)[number]["visualType"]) => {
    switch (visualType) {
      case "queuefree":
        return <QueueFree3DScene />;
      case "parityx":
        return <ParityXStage />;
      case "loantrack":
        return <LoanTrackStage />;
      case "turbofanguard":
        return <TurbofanPBRScene cameraProgress={0.68} />;
      case "readlips":
        return <ReadLipsStage />;
      case "foodbiz":
        return <FoodBizStage />;
      case "organbridge":
        return <OrganBridgeStage />;
    }
  };

  const heroActive = heroProgress < 0.96;

  return (
    <div className="relative bg-black text-white selection:bg-[#ff3b1d] selection:text-white">
      {/* Top Cinema Progress Line */}
      <div className="fixed inset-x-0 top-0 z-50 h-[2px] bg-white/10">
        <div
          className="h-full bg-[#ff3b1d] transition-[width] duration-75"
          style={{ width: `${Math.round(globalProgress * 100)}%` }}
        />
      </div>

      {/* Persistent Top Navigation + Mode Switcher */}
      <header className="fixed inset-x-0 top-0 z-40 border-b border-white/[0.07] bg-black/75 backdrop-blur-md">
        <div className="site-container flex h-14 items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => scrollToTarget(0)}
            className="font-mono text-[11px] font-semibold tracking-[0.18em] text-white uppercase hover:text-[#ff3b1d]"
          >
            ASHIQ RAHMAN S.
          </button>

          <nav className="hidden items-center gap-6 font-mono text-[10px] tracking-[0.16em] text-zinc-400 uppercase md:flex">
            <button type="button" onClick={() => scrollToTarget("#act-about")} className="hover:text-white">
              ABOUT
            </button>
            <button type="button" onClick={() => scrollToTarget("#act-projects")} className="hover:text-white">
              PROJECTS
            </button>
            <button type="button" onClick={() => scrollToTarget("#act-journey")} className="hover:text-white">
              JOURNEY
            </button>
            <button type="button" onClick={() => scrollToTarget("#act-play")} className="hover:text-white">
              PLAY
            </button>
            <button type="button" onClick={() => scrollToTarget("#act-contact")} className="hover:text-white">
              CONTACT
            </button>
          </nav>

          <div className="flex items-center gap-2">
            {!introDone && (
              <button
                type="button"
                onClick={handleSkipIntro}
                className="inline-flex items-center gap-1 rounded-full border border-white/20 px-2.5 py-1 font-mono text-[10px] tracking-[0.1em] text-zinc-200 uppercase hover:border-[#ff3b1d] hover:text-[#ff3b1d]"
              >
                <SkipForward size={10} />
                Skip
              </button>
            )}

            <button
              type="button"
              onClick={() => setAutoPlay((p) => !p)}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/[0.04] px-3 py-1 font-mono text-[10px] tracking-[0.1em] text-zinc-200 uppercase hover:border-[#ff3b1d] hover:text-[#ff3b1d]"
              title="Toggle autonomous Cinematic Film playback"
            >
              {autoPlay ? <Pause size={10} /> : <Film size={10} />}
              <span className="hidden sm:inline">{autoPlay ? "Pause Film" : "Cinematic"}</span>
            </button>

            <button
              type="button"
              onClick={() => setQuickExploreOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#ff3b1d] px-3 py-1 font-mono text-[10px] font-medium tracking-[0.1em] text-white uppercase hover:bg-[#ff563a]"
            >
              <Compass size={11} />
              Quick Explore
            </button>
          </div>
        </div>
      </header>

      {/* Quick Explore Drawer */}
      {quickExploreOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/80 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Quick Explore Navigation"
        >
          <div className="flex h-full w-full max-w-md flex-col justify-between overflow-y-auto border-l border-white/15 bg-zinc-950 p-6">
            <div>
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div>
                  <p className="font-mono text-[10px] tracking-[0.18em] text-[#ff3b1d] uppercase">
                    QUICK EXPLORE MODE
                  </p>
                  <h2 className="mt-1 font-display text-xl font-bold text-white">
                    Direct Chapter Jump
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setQuickExploreOpen(false)}
                  aria-label="Close Quick Explore"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/20 text-zinc-300 hover:border-white hover:text-white"
                >
                  <X size={14} />
                </button>
              </div>

              <div className="mt-5 space-y-2">
                <button
                  type="button"
                  onClick={() => scrollToTarget(0)}
                  className="flex w-full items-center justify-between rounded border border-white/10 bg-white/[0.02] px-4 py-2.5 text-left font-mono text-xs text-zinc-200 hover:border-[#ff3b1d]"
                >
                  <span>ACT I · CINEMATIC HERO</span>
                  <span className="text-zinc-500">01</span>
                </button>
                <button
                  type="button"
                  onClick={() => scrollToTarget("#act-about")}
                  className="flex w-full items-center justify-between rounded border border-white/10 bg-white/[0.02] px-4 py-2.5 text-left font-mono text-xs text-zinc-200 hover:border-[#ff3b1d]"
                >
                  <span>ACT II · ENGINEERING MIND</span>
                  <span className="text-zinc-500">02</span>
                </button>

                <p className="pt-3 font-mono text-[10px] tracking-[0.16em] text-zinc-500 uppercase">
                  ACT III · 7 ENGINEERING SHOWCASES
                </p>
                {PORTFOLIO.projects.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => scrollToTarget(`#project-${p.id}`)}
                    className="flex w-full items-center justify-between gap-3 rounded border border-white/10 bg-white/[0.02] px-4 py-2.5 text-left hover:border-[#ff3b1d]"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="font-mono text-xs font-semibold text-white">
                        {p.titlePrimary} {p.titleSecondary ?? ""}
                      </div>
                      <div className="truncate font-mono text-[10px] text-zinc-400">{p.category}</div>
                    </div>
                    <span className="shrink-0 font-mono text-[10px] text-[#ff3b1d]">{p.index}</span>
                  </button>
                ))}

                <p className="pt-3 font-mono text-[10px] tracking-[0.16em] text-zinc-500 uppercase">
                  FINALE &amp; INTERACTIVE LAB
                </p>
                <button
                  type="button"
                  onClick={() => scrollToTarget("#act-journey")}
                  className="flex w-full items-center justify-between rounded border border-white/10 bg-white/[0.02] px-4 py-2.5 text-left font-mono text-xs text-zinc-200 hover:border-[#ff3b1d]"
                >
                  <span>ACT IV · EDUCATION &amp; JOURNEY</span>
                  <span className="text-zinc-500">04</span>
                </button>
                <button
                  type="button"
                  onClick={() => scrollToTarget("#act-play")}
                  className="flex w-full items-center justify-between rounded border border-white/10 bg-white/[0.02] px-4 py-2.5 text-left font-mono text-xs text-zinc-200 hover:border-[#ff3b1d]"
                >
                  <span>ACT V · AI THAT SHIPS PLAYGROUND</span>
                  <span className="text-zinc-500">05</span>
                </button>
                <button
                  type="button"
                  onClick={() => scrollToTarget("#act-contact")}
                  className="flex w-full items-center justify-between rounded border border-white/10 bg-white/[0.02] px-4 py-2.5 text-left font-mono text-xs text-zinc-200 hover:border-[#ff3b1d]"
                >
                  <span>ACT VI · CONTACT FINALE</span>
                  <span className="text-zinc-500">06</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================
          ACT I & ACT II — Persistent WebGL Hero -> Neural Manifold (220svh)
      ======================================================================== */}
      <div ref={heroTrackRef} className="relative h-[220svh] w-full">
        {/* Background PORTFOLIO wordmark (z-[1] BEHIND portrait) */}
        {heroActive && (
          <div
            className="pointer-events-none fixed inset-0 z-[1] flex items-center justify-center"
            style={{ opacity: Math.max(0, 1 - heroProgress * 2.4) }}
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
        )}

        {/* Persistent GPU Particle & Portrait Canvas (z-[2]) */}
        {heroActive && (
          <div
            className="pointer-events-none fixed inset-0 z-[2] transition-opacity duration-300"
            style={{ opacity: heroProgress < 0.88 ? 1 : 0 }}
          >
            <AnimaticWorldCanvas stateRef={worldStateRef} onMetrics={() => {}} />
          </div>
        )}

        {/* Sticky Overlay Stage (z-[10] IN FRONT OF portrait) */}
        <div className="sticky top-0 z-[10] flex h-[100svh] w-full items-center justify-center overflow-hidden">
          {/* Hero Split Margins */}
          <div
            ref={heroMarginsRef}
            className="site-container pointer-events-none absolute inset-x-0 bottom-0 flex flex-col justify-between gap-3 bg-gradient-to-t from-black via-black/95 to-transparent pt-14 pb-10 opacity-0 sm:flex-row sm:items-end sm:pb-12"
            style={{
              opacity: introDone ? Math.max(0, 1 - heroProgress * 2.6) : undefined,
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

          {/* ACT II — Engineering Mind Intro (Left half clear of right Neural Manifold) */}
          {heroProgress > 0.30 && heroProgress < 0.98 && (
            <div
              id="act-about"
              className="site-container relative z-[10] flex items-center"
              style={{
                opacity: Math.min(1, (heroProgress - 0.30) * 6) * Math.min(1, (0.98 - heroProgress) * 6),
              }}
            >
              <div className="max-w-md rounded-[8px] border border-white/[0.12] bg-black/94 p-6 sm:p-8">
                <p className="font-mono text-[10px] tracking-[0.18em] text-[#ff3b1d] uppercase">
                  ACT II // THE ENGINEERING MIND
                </p>
                <h2 className="text-metallic mt-2 font-display text-4xl font-extrabold sm:text-5xl">
                  {PORTFOLIO.intro.heading}
                </h2>
                <p className="mt-4 text-sm leading-relaxed text-zinc-200 sm:text-base">
                  {PORTFOLIO.intro.statement}
                </p>
                <div className="mt-5 flex flex-wrap gap-2">
                  {PORTFOLIO.stack.rowOne.slice(0, 8).map((s) => (
                    <span
                      key={s}
                      className="rounded border border-white/15 bg-zinc-950 px-2.5 py-1 font-mono text-[10px] text-zinc-300 uppercase"
                    >
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Dual-Row Stack Marquee Bridge */}
      <section className="relative z-10 overflow-hidden border-y border-white/10 bg-zinc-950/80 py-7">
        <div className="marquee-track-left flex w-max gap-6 font-mono text-xs tracking-[0.18em] text-zinc-400 uppercase">
          {[...PORTFOLIO.stack.rowOne, ...PORTFOLIO.stack.rowOne].map((item, idx) => (
            <span key={`r1-${idx}`} className="inline-flex items-center gap-6">
              <span>{item}</span>
              <span className="text-[#ff3b1d]">◆</span>
            </span>
          ))}
        </div>
        <div className="marquee-track-right mt-4 flex w-max gap-6 font-mono text-xs tracking-[0.18em] text-zinc-500 uppercase">
          {[...PORTFOLIO.stack.rowTwo, ...PORTFOLIO.stack.rowTwo].map((item, idx) => (
            <span key={`r2-${idx}`} className="inline-flex items-center gap-6">
              <span>{item}</span>
              <span className="text-white/30">·</span>
            </span>
          ))}
        </div>
      </section>

      {/* ========================================================================
          ACT III — ALL 7 ENGINEERING SHOWCASES (Balanced 58% Stage / 42% Panel)
      ======================================================================== */}
      <section id="act-projects" className="relative z-10 py-20">
        <div className="site-container mb-14 flex flex-col justify-between gap-4 border-b border-white/10 pb-8 sm:flex-row sm:items-end">
          <div>
            <p className="font-mono text-[10px] tracking-[0.18em] text-[#ff3b1d] uppercase">
              ACT III // {PORTFOLIO.projectsSection.eyebrow}
            </p>
            <h2 className="text-metallic mt-2 font-display text-4xl font-extrabold tracking-tight uppercase sm:text-6xl">
              FEATURED ENGINEERING
            </h2>
          </div>
          <p className="max-w-sm font-mono text-[11px] leading-relaxed text-zinc-400 uppercase">
            Seven domain-specific interactive visualizations paired with real architecture and verified engineering scope.
          </p>
        </div>

        <div className="site-container space-y-24">
          {PORTFOLIO.projects.map((project, idx) => {
            const reverseOnDesktop = idx % 2 === 1;
            return (
              <article
                key={project.id}
                id={`project-${project.id}`}
                className="grid min-h-[76svh] grid-cols-1 items-stretch gap-6 lg:grid-cols-12"
              >
                <div
                  className={`relative h-[380px] overflow-hidden rounded-[8px] border border-white/12 bg-zinc-950 sm:h-[440px] lg:col-span-7 lg:h-[580px] ${
                    reverseOnDesktop ? "lg:order-2" : "lg:order-1"
                  }`}
                >
                  {renderProjectStage(project.visualType)}
                </div>

                <div
                  className={`lg:col-span-5 ${
                    reverseOnDesktop ? "lg:order-1" : "lg:order-2"
                  }`}
                >
                  <ProjectTelemetryPanel project={project} />
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* ========================================================================
          ACT IV — EDUCATION & JOURNEY
      ======================================================================== */}
      <section id="act-journey" className="relative z-10 border-t border-white/10 bg-zinc-950/60 py-24">
        <div className="site-container">
          <div className="mb-12 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="font-mono text-[10px] tracking-[0.18em] text-[#ff3b1d] uppercase">
                ACT IV // {PORTFOLIO.journey.eyebrow}
              </p>
              <h2 className="text-metallic mt-2 font-display text-3xl font-extrabold tracking-tight uppercase sm:text-5xl">
                {PORTFOLIO.journey.heading}
              </h2>
            </div>
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] tracking-[0.14em] text-zinc-400 uppercase">
              <Layers size={12} className="text-[#ff3b1d]" />
              5 VERIFIED MILESTONES
            </span>
          </div>

          <div className="divide-y divide-white/10 border-y border-white/10">
            {PORTFOLIO.journey.items.map((item) => (
              <div
                key={`${item.period}-${item.org}`}
                className="grid grid-cols-1 gap-4 py-6 sm:grid-cols-12 sm:items-baseline"
              >
                <div className="font-mono text-xs tracking-[0.12em] text-[#ff3b1d] uppercase sm:col-span-3">
                  {item.period}
                </div>
                <div className="sm:col-span-4">
                  <h3 className="font-display text-lg font-bold text-white">{item.role}</h3>
                  <p className="mt-0.5 font-mono text-[11px] text-zinc-400 uppercase">{item.org}</p>
                </div>
                <p className="text-sm leading-relaxed text-zinc-300 sm:col-span-5">{item.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ========================================================================
          ACT V — SIGNATURE INTERACTIVE PLAYGROUND (AI THAT SHIPS)
      ======================================================================== */}
      <section id="act-play" className="relative z-10 border-t border-white/10 bg-black">
        <Playground />
      </section>

      {/* ========================================================================
          ACT VI — CINEMATIC FINALE (LET'S BUILD WHAT'S NEXT.)
      ======================================================================== */}
      <footer
        id="act-contact"
        className="relative z-10 overflow-hidden border-t border-white/10 bg-zinc-950 py-24"
      >
        <div className="site-container">
          <p className="font-mono text-[10px] tracking-[0.18em] text-[#ff3b1d] uppercase">
            ACT VI // {PORTFOLIO.contact.eyebrow}
          </p>
          <h2 className="text-metallic mt-4 font-display text-[clamp(2.8rem,8.5vw,7.2rem)] leading-[0.9] font-extrabold tracking-tight uppercase">
            {PORTFOLIO.contact.headingLines.map((line) => (
              <span key={line} className="block">
                {line}
              </span>
            ))}
          </h2>

          <p className="mt-6 max-w-xl text-sm leading-relaxed text-zinc-300 sm:text-base">
            {PORTFOLIO.contact.description}
          </p>

          <div className="mt-9 flex flex-wrap items-center gap-3">
            <a
              href={PORTFOLIO.identity.linkedin}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-[#ff3b1d] px-6 py-3 font-mono text-xs font-semibold tracking-[0.12em] text-white uppercase hover:bg-[#ff563a]"
            >
              LinkedIn
              <ArrowUpRight size={14} />
            </a>
            <a
              href={PORTFOLIO.identity.github}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-white/20 px-6 py-3 font-mono text-xs font-semibold tracking-[0.12em] text-white uppercase hover:border-white"
            >
              GitHub
              <ArrowUpRight size={14} />
            </a>
            <a
              href={PORTFOLIO.identity.companyUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-white/20 px-6 py-3 font-mono text-xs font-semibold tracking-[0.12em] text-white uppercase hover:border-white"
            >
              QueueFree
              <ArrowUpRight size={14} />
            </a>
            <button
              type="button"
              onClick={handleCopyEmail}
              className="inline-flex items-center gap-2 rounded-full border border-white/20 px-5 py-3 font-mono text-xs tracking-[0.12em] text-zinc-200 uppercase hover:border-[#ff3b1d] hover:text-[#ff3b1d]"
            >
              {copied ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
              {copied ? PORTFOLIO.contact.copiedLabel : PORTFOLIO.contact.secondaryCta}
            </button>
          </div>

          <div className="mt-16 flex flex-col justify-between gap-4 border-t border-white/10 pt-8 font-mono text-[10px] tracking-[0.14em] text-zinc-500 uppercase sm:flex-row sm:items-center">
            <span>{PORTFOLIO.contact.copyright}</span>
            <button
              type="button"
              onClick={() => scrollToTarget(0)}
              className="inline-flex w-fit items-center gap-1.5 text-zinc-300 hover:text-[#ff3b1d]"
            >
              Back to top
              <ArrowUp size={12} />
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
