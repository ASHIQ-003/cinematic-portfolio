"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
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
  Play,
  RotateCcw,
  SkipForward,
} from "lucide-react";
import { PORTFOLIO } from "@/data/portfolio";
import { CASE_STUDIES, type ProjectCaseStudy } from "@/data/caseStudies";
import { ENGINEERING_ARCHIVE } from "@/data/engineeringArchive";
import {
  AnimaticWorldCanvas,
  type AnimaticState,
} from "@/components/animatic/AnimaticWorldCanvas";
import { AboutMindChapter } from "./AboutMindChapter";
import { CaseStudyModal } from "./CaseStudyModal";
import { EngineeringArchive } from "./EngineeringArchive";
import { TransitionBridgeOverlay } from "./TransitionBridgeOverlay";
import { UnifiedProjectStage } from "./UnifiedProjectStage";
import { PerfDebugHud } from "./PerfDebugHud";
import {
  getPlaybackRate,
  getSegmentAt,
  getTotalDurationLabel,
  type PlaybackMode,
} from "@/lib/playbackTimeline";
import {
  detectInitialBudgets,
  GPU_BUDGETS,
  MEMORY_BUDGETS,
  NETWORK_BUDGETS,
  type AdaptiveBudgets,
} from "@/lib/performanceProfile";

const ASHIQ_CHARS = ["A", "S", "H", "I", "Q"];
const PORTFOLIO_CHARS = ["P", "O", "R", "T", "F", "O", "L", "I", "O"];

const PROJECT_STAGE_START = 0.265;
const PROJECT_STAGE_END = 0.84;

const CHAPTER_PILLS = [
  { label: "01 HERO", target: 0.0 },
  { label: "02 ABOUT", target: 0.055 },
  { label: "03 MIND", target: 0.228 },
  { label: "04 WORK", target: 0.295 },
  { label: "05 JOURNEY", target: 0.868 },
  { label: "06 ARCHIVE", target: 0.924 },
  { label: "07 NEXT", target: 0.99 },
];

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smoothstep = (edge0: number, edge1: number, x: number) => {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
};

export function CinematicFilmExperience() {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const lenisRef = useRef<Lenis | null>(null);
  const introTlRef = useRef<gsap.core.Timeline | null>(null);

  const worldStateRef = useRef<AnimaticState>({
    progress: 0,
    heroReveal: 0,
    hospitalMix: 0,
    particleFade: 0,
    mouseX: 99,
    mouseY: 99,
  });

  const [progress, setProgress] = useState(0);
  const [introDone, setIntroDone] = useState(false);
  const [autoPlay, setAutoPlay] = useState(false);
  // Single Play Film mode uses concise showreel pacing (~2:00); manual scrolling ALWAYS shows full documentary copy.
  const playbackMode: PlaybackMode = "showreel";
  const [copied, setCopied] = useState(false);
  const [caseStudyOpen, setCaseStudyOpen] = useState(false);
  const [modalProjectId, setModalProjectId] = useState<string | null>(null);
  const [budgets, setBudgets] = useState<AdaptiveBudgets>(() => ({
    gpu: GPU_BUDGETS.high,
    network: NETWORK_BUDGETS.fast,
    memory: MEMORY_BUDGETS.generous,
  }));
  const [perfReady, setPerfReady] = useState(false);

  useEffect(() => {
    setBudgets(detectInitialBudgets());
    setPerfReady(true);
  }, []);

  const useMobileAssets = budgets.network.assetTier === "540p";
  const bridgeRoot = useMobileAssets ? "/bridges-mobile" : "/bridges";
  const aboutRoot = useMobileAssets ? "/about-seq-mobile" : "/about-seq";
  const mobileCanvasDpr = budgets.gpu.tier === "high" ? 2 : 1;
  const mobileTargetFps = budgets.gpu.tier === "high" ? 0 : 30;
  const wasAutoPlayingRef = useRef(false);
  const archivePausedRef = useRef(false);
  // Independent float64 playback accumulator prevents subpixel scroll rounding stalls at 60/120/144 Hz
  const autoProgressRef = useRef(0);
  const isAutoScrollingRef = useRef(false);

  const openCaseStudy = useCallback(
    (explicitId?: string) => {
      wasAutoPlayingRef.current = autoPlay;
      setAutoPlay(false);
      lenisRef.current?.stop();
      const sp = Math.min(
        1,
        Math.max(
          0,
          (window.scrollY /
            Math.max(1, document.documentElement.scrollHeight - window.innerHeight) -
            PROJECT_STAGE_START) /
            (PROJECT_STAGE_END - PROJECT_STAGE_START)
        )
      );
      const pIdx = Math.min(
        PORTFOLIO.projects.length - 1,
        Math.max(0, Math.floor(sp * PORTFOLIO.projects.length))
      );
      const pid = explicitId ?? PORTFOLIO.projects[pIdx].id;
      setModalProjectId(pid);
      setCaseStudyOpen(true);
      const url = new URL(window.location.href);
      url.searchParams.set("project", pid);
      window.history.replaceState({}, "", url.toString());
    },
    [autoPlay]
  );

  const closeCaseStudy = useCallback(() => {
    setCaseStudyOpen(false);
    setModalProjectId(null);
    const url = new URL(window.location.href);
    url.searchParams.delete("project");
    window.history.replaceState({}, "", url.toString());
    lenisRef.current?.start();
    if (wasAutoPlayingRef.current) {
      setAutoPlay(true);
    }
  }, []);

  const dotRef = useRef<HTMLDivElement | null>(null);
  const stemRef = useRef<HTMLDivElement | null>(null);
  const travelerRef = useRef<HTMLSpanElement | null>(null);
  const ashiqRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const portRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const wordmarkStageRef = useRef<HTMLDivElement | null>(null);
  const heroMarginsRef = useRef<HTMLDivElement | null>(null);

  const buildAndPlayIntro = useCallback((forceAnimate = false) => {
    const ashiqEls = ashiqRefs.current.filter(Boolean) as HTMLSpanElement[];
    const portEls = portRefs.current.filter(Boolean) as HTMLSpanElement[];
    const ashiqI = ashiqRefs.current[3];
    const portI = portRefs.current[7];
    const traveler = travelerRef.current;

    if (!ashiqI || !portI || !traveler || !wordmarkStageRef.current) return;

    introTlRef.current?.kill();

    const prefersReduced =
      !forceAnimate && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const targetRiseY =
      window.innerWidth < 640 ? -window.innerHeight * 0.22 : -window.innerHeight * 0.17;

    gsap.set([dotRef.current, stemRef.current, traveler], { clearProps: "all" });
    gsap.set(ashiqEls, { opacity: 0, yPercent: 0 });
    gsap.set(portEls, { opacity: 0, yPercent: 0 });
    gsap.set(wordmarkStageRef.current, { y: 0 });
    gsap.set(heroMarginsRef.current, { opacity: 0, y: 18 });
    worldStateRef.current.heroReveal = 0;
    setIntroDone(false);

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

    const tl = gsap.timeline({
      onComplete: () => setIntroDone(true),
    });
    introTlRef.current = tl;

    // Signature Continuous Glyph Sequence: DOT -> ! -> persistent red I -> ASHIQ -> I -> PORTFOLIO -> HERO
    // Real anticipation, squash-stretch strike, lean-into-travel momentum, and settled lock into PORTFOLIO.
    tl.fromTo(
      dotRef.current,
      { scale: 0, opacity: 0, y: -18 },
      { scale: 1, opacity: 1, y: 0, duration: 0.34, ease: "back.out(2.4)" }
    )
      .to(dotRef.current, { scaleX: 1.25, scaleY: 0.72, duration: 0.08, ease: "power2.in" })
      .fromTo(
        stemRef.current,
        { scaleY: 0, scaleX: 0.85, opacity: 0, rotate: -11, transformOrigin: "bottom center" },
        { scaleY: 1.08, scaleX: 1, opacity: 1, rotate: -11, duration: 0.3, ease: "expo.out" }
      )
      .to(dotRef.current, { scale: 0, opacity: 0, duration: 0.14, ease: "power2.in" })
      .to(
        stemRef.current,
        { rotate: 0, x: ashiqIX, scaleY: 1, duration: 0.4, ease: "expo.inOut" },
        "<"
      )
      .set(traveler, { x: ashiqIX, opacity: 1, scaleY: 1.08 })
      .set(stemRef.current, { opacity: 0 })
      .to(traveler, { scaleY: 1, duration: 0.18, ease: "back.out(2)" })
      .fromTo(
        ashiqOthers,
        { yPercent: 108, opacity: 0 },
        { yPercent: 0, opacity: 1, duration: 0.44, stagger: { each: 0.038, from: "center" }, ease: "expo.out" },
        "-=0.14"
      )
      .to({}, { duration: 0.26 })
      .to(ashiqOthers, {
        yPercent: -108,
        opacity: 0,
        duration: 0.32,
        stagger: { each: 0.022, from: "edges" },
        ease: "expo.in",
      })
      // Persistent red I leans forward into motion, overshoots slightly, then snaps cleanly into PORTFOLIO
      .to(traveler, { rotate: -6, scaleY: 0.94, duration: 0.12, ease: "power2.in" }, "-=0.06")
      .to(traveler, { x: portIX, rotate: 4, scaleY: 1.04, duration: 0.46, ease: "expo.inOut" })
      .to(traveler, { rotate: 0, scaleY: 1, duration: 0.16, ease: "back.out(2.2)" })
      .fromTo(
        portOthers,
        { yPercent: 108, opacity: 0 },
        { yPercent: 0, opacity: 1, duration: 0.44, stagger: { each: 0.022, from: "edges" }, ease: "expo.out" },
        "-=0.34"
      )
      .set(portI, { opacity: 1 })
      .set(traveler, { opacity: 0 })
      .to(
        wordmarkStageRef.current,
        { y: targetRiseY, duration: 0.85, ease: "expo.inOut" },
        "-=0.16"
      )
      .fromTo(
        worldStateRef.current,
        { heroReveal: 0 },
        { heroReveal: 1, duration: 1.45, ease: "power2.out" },
        "-=0.45"
      )
      .fromTo(
        heroMarginsRef.current,
        { y: 18, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.55, ease: "power3.out" },
        "-=0.75"
      );
  }, []);

  useEffect(() => {
    let cancelled = false;
    const ready = document.fonts ? document.fonts.ready : Promise.resolve();
    ready.then(() => {
      if (!cancelled) {
        buildAndPlayIntro(true);
      }
    });
    return () => {
      cancelled = true;
      introTlRef.current?.kill();
    };
  }, [buildAndPlayIntro]);

  // Unified Lenis Scroll & Persistent World Timeline Sync (1200svh)
  useEffect(() => {
    // Prevent browser scroll restoration from jumping back to the finale after the opening sequence
    if ("scrollRestoration" in window.history) {
      window.history.scrollRestoration = "manual";
    }
    window.scrollTo(0, 0);

    const lenis = new Lenis({
      lerp: 0.09,
      smoothWheel: true,
      wheelMultiplier: 0.95,
    });
    lenisRef.current = lenis;
    lenis.scrollTo(0, { immediate: true, force: true });

    const applyWorldState = (p: number) => {
      if (p <= 0.278) {
        // Gentle Hero portrait exit (0 -> 0.032) so dense white particles never obscure face before About Me fades in.
        // Engineering Mind Neural Manifold -> Hospital Morph resumes cleanly AFTER Vision fades out (0.208 -> 0.278).
        const worldP =
          p <= 0.04
            ? (p / 0.04) * 0.032
            : 0.08 + clamp01((p - 0.208) / (0.278 - 0.208)) * 0.22;
        const hospitalMix = smoothstep(0.224, 0.265, p);
        const particleFade = smoothstep(0.262, 0.278, p);
        worldStateRef.current.progress = worldP;
        worldStateRef.current.hospitalMix = hospitalMix;
        worldStateRef.current.particleFade = particleFade;
      } else if (p >= 0.94) {
        // Orbital Horizon ring softly returns for ACT VI Finale
        worldStateRef.current.progress = 0.78 + smoothstep(0.94, 0.99, p) * 0.22;
        worldStateRef.current.hospitalMix = 0;
        worldStateRef.current.particleFade = 0.35;
      } else {
        // Suspend WorldCanvas completely during Project Showcases, Journey, and Archive
        worldStateRef.current.progress = 0.56;
        worldStateRef.current.hospitalMix = 0;
        worldStateRef.current.particleFade = 1;
      }
    };

    // Coalesce high-frequency scroll events (Lenis + native 120 Hz touch) to at most 1 React re-render per frame
    let scrollRafPending = false;
    let lastCommittedP = -1;
    let latestP = 0;

    const commitProgress = () => {
      scrollRafPending = false;
      if (Math.abs(latestP - lastCommittedP) > 0.0001) {
        lastCommittedP = latestP;
        setProgress(latestP);
      }
    };

    const onScroll = () => {
      // Ignore native scroll events fired by our float64 autoplay loop so Lenis/rounding never overwrites accumulator
      if (isAutoScrollingRef.current) return;
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const p = clamp01(window.scrollY / maxScroll);
      latestP = p;
      autoProgressRef.current = p;
      applyWorldState(p);
      if (!scrollRafPending) {
        scrollRafPending = true;
        requestAnimationFrame(commitProgress);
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

  // Direct shareable ?project=<id> deep link support
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const pid = params.get("project");
    if (!pid) return;
    const pIdx = PORTFOLIO.projects.findIndex((p) => p.id === pid);
    if (pIdx === -1) return;
    const targetProgress =
      PROJECT_STAGE_START +
      ((pIdx + 0.5) / PORTFOLIO.projects.length) * (PROJECT_STAGE_END - PROJECT_STAGE_START);
    const timer = window.setTimeout(() => {
      introTlRef.current?.progress(1);
      setIntroDone(true);
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      window.scrollTo({ top: maxScroll * targetProgress, behavior: "auto" });
      setProgress(targetProgress);
      setModalProjectId(pid);
      setCaseStudyOpen(true);
    }, 120);
    return () => window.clearTimeout(timer);
  }, []);

  // Adaptive Chapter-Specific Director Playback (Showreel ~1:50 vs Full Experience ~5:04)
  // Uses an independent float64 progress accumulator so subpixel increments never round down to 0 at 60/120/144 Hz.
  useEffect(() => {
    if (!autoPlay) {
      isAutoScrollingRef.current = false;
      lenisRef.current?.start();
      return;
    }

    const lenis = lenisRef.current;
    lenis?.stop();
    isAutoScrollingRef.current = true;

    const maxInit = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    autoProgressRef.current = clamp01(window.scrollY / maxInit);
    let lastRoundedY = Math.round(window.scrollY);
    let rafId = 0;
    let last = performance.now();

    const cancelOnManualInput = () => {
      isAutoScrollingRef.current = false;
      setAutoPlay(false);
    };
    window.addEventListener("wheel", cancelOnManualInput, { passive: true });
    window.addEventListener("touchstart", cancelOnManualInput, { passive: true });

    const step = (now: number) => {
      if (!isAutoScrollingRef.current) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;

      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const currentP = autoProgressRef.current;
      const seg = getSegmentAt(currentP);

      if (seg.autoPauseOnEnter && !archivePausedRef.current) {
        archivePausedRef.current = true;
        isAutoScrollingRef.current = false;
        setAutoPlay(false);
        return;
      }

      // Compute visible word count of the active beat so Full mode dynamically adapts reading holds at ~160 WPM
      let activeBeatWords: number | undefined;
      if (seg.id === "work") {
        const sp = clamp01((currentP - PROJECT_STAGE_START) / (PROJECT_STAGE_END - PROJECT_STAGE_START));
        const pIdx = Math.min(PORTFOLIO.projects.length - 1, Math.max(0, Math.floor(sp * PORTFOLIO.projects.length)));
        const localBeat = (sp * PORTFOLIO.projects.length) % 1;
        const bIdx = Math.min(3, Math.floor(localBeat * 4));
        const study = CASE_STUDIES[PORTFOLIO.projects[pIdx].id];
        const beat = study?.beats[bIdx];
        if (beat) {
          const text = `${beat.headline} ${beat.body} ${(beat.bullets ?? []).join(" ")}`;
          activeBeatWords = text.trim().split(/\s+/).filter(Boolean).length;
        }
      }

      const dp = getPlaybackRate(currentP, playbackMode, activeBeatWords) * dt;
      const nextP = clamp01(currentP + dp);
      autoProgressRef.current = nextP;
      setProgress(nextP);

      // Keep persistent WebGL world in sync with float64 progress
      if (nextP <= 0.278) {
        worldStateRef.current.progress =
          nextP <= 0.04
            ? (nextP / 0.04) * 0.032
            : 0.08 + clamp01((nextP - 0.208) / (0.278 - 0.208)) * 0.22;
        worldStateRef.current.hospitalMix = smoothstep(0.224, 0.265, nextP);
        worldStateRef.current.particleFade = smoothstep(0.262, 0.278, nextP);
      } else if (nextP >= 0.94) {
        worldStateRef.current.progress = 0.78 + smoothstep(0.94, 0.99, nextP) * 0.22;
        worldStateRef.current.hospitalMix = 0;
        worldStateRef.current.particleFade = 0.35;
      } else {
        worldStateRef.current.progress = 0.56;
        worldStateRef.current.hospitalMix = 0;
        worldStateRef.current.particleFade = 1;
      }

      const roundedY = Math.round(nextP * maxScroll);
      if (roundedY !== lastRoundedY) {
        lastRoundedY = roundedY;
        window.scrollTo({ top: roundedY, behavior: "instant" });
      }

      if (nextP >= 1) {
        isAutoScrollingRef.current = false;
        setAutoPlay(false);
        return;
      }
      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("wheel", cancelOnManualInput);
      window.removeEventListener("touchstart", cancelOnManualInput);
      isAutoScrollingRef.current = false;
      lenis?.start();
    };
  }, [autoPlay, playbackMode]);

  const jumpToChapter = useCallback((targetRatio: number) => {
    setAutoPlay(false);
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    lenisRef.current?.scrollTo(maxScroll * targetRatio, { duration: 1.15 });
  }, []);

  const handleReplayIntro = useCallback(() => {
    setAutoPlay(false);
    lenisRef.current?.stop();
    window.scrollTo({ top: 0, behavior: "auto" });
    lenisRef.current?.scrollTo(0, { immediate: true, force: true });
    setProgress(0);
    worldStateRef.current.progress = 0;
    worldStateRef.current.hospitalMix = 0;
    worldStateRef.current.particleFade = 0;
    worldStateRef.current.heroReveal = 0;
    buildAndPlayIntro(true);
    requestAnimationFrame(() => {
      lenisRef.current?.start();
    });
  }, [buildAndPlayIntro]);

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

  // Continuous choreography curves — strictly separated so Hero, About Me (6 chapters), Vision, Engineering Mind, and QueueFree NEVER overlap
  const heroWordmarkOpacity = 1 - smoothstep(0.010, 0.028, progress);
  const heroWorldOpacity = 1 - smoothstep(0.014, 0.028, progress);
  // Lazily fetch the 25.22 MB About Me sequence only when near/inside the chapter; evict while in 3D project showcases to save RAM
  const aboutPreloadActive = progress >= 0.008 && progress <= 0.255;
  const aboutOpacity =
    smoothstep(0.026, 0.040, progress) * (1 - smoothstep(0.186, 0.202, progress));
  const aboutLocalProgress = clamp01((progress - 0.028) / (0.200 - 0.028));
  // Engineering Mind particles fade in strictly AFTER Vision (06) reaches opacity 0 at 0.202
  const mindWorldOpacity =
    smoothstep(0.208, 0.224, progress) * (1 - smoothstep(0.268, 0.282, progress));
  const finaleWorldOpacity = smoothstep(0.94, 0.96, progress);
  const worldCanvasOpacity = Math.max(heroWorldOpacity, mindWorldOpacity, finaleWorldOpacity);
  const mindIntroOpacity =
    smoothstep(0.218, 0.232, progress) * (1 - smoothstep(0.252, 0.266, progress));
  const mindIntroX =
    (1 - smoothstep(0.218, 0.232, progress)) * -24 - smoothstep(0.252, 0.266, progress) * 24;

  const journeyOpacity =
    smoothstep(0.842, 0.858, progress) * (1 - smoothstep(0.888, 0.902, progress));
  const playOpacity =
    smoothstep(0.898, 0.914, progress) * (1 - smoothstep(0.946, 0.958, progress));
  const finaleOpacity = smoothstep(0.956, 0.974, progress);

  const projectStageStart = PROJECT_STAGE_START;
  const projectStageEnd = PROJECT_STAGE_END;
  const projectStageProgress = clamp01(
    (progress - projectStageStart) / (projectStageEnd - projectStageStart)
  );
  const projectStageOpacity =
    smoothstep(0.256, 0.272, progress) * (1 - smoothstep(0.825, 0.846, progress));
  const activeProjectIndex = Math.min(
    PORTFOLIO.projects.length - 1,
    Math.max(0, Math.floor(projectStageProgress * PORTFOLIO.projects.length))
  );
  const activeProject = PORTFOLIO.projects[activeProjectIndex];

  return (
    <div ref={trackRef} className="relative bg-black text-white selection:bg-[#ff3b1d] selection:text-white">
      {/* Top Cinema Progress Line */}
      <div
        className={`fixed inset-x-0 top-0 z-50 h-[2px] bg-white/10 transition-opacity duration-500 ${
          introDone ? "opacity-100" : "opacity-0"
        }`}
      >
        <div className="h-full bg-[#ff3b1d]" style={{ width: `${Math.round(progress * 100)}%` }} />
      </div>

      {/* Floating Skip Control during Opening (all other nav hidden until PORTFOLIO settles) */}
      {!introDone && (
        <button
          type="button"
          onClick={handleSkipIntro}
          className="fixed top-4 right-5 z-50 inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-black/80 px-3.5 py-1.5 font-mono text-[10px] tracking-[0.12em] text-zinc-200 uppercase backdrop-blur-md hover:border-[#ff3b1d] hover:text-[#ff3b1d]"
        >
          <SkipForward size={11} />
          Skip
        </button>
      )}

      {/* Top Film Director Bar (Hidden during opening intro) */}
      <header
        className={`fixed inset-x-0 top-0 z-40 border-b border-white/[0.08] bg-black/80 backdrop-blur-md transition-opacity duration-500 ${
          introDone ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0"
        }`}
      >
        <div className="site-container flex h-14 items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => jumpToChapter(0)}
              className="font-mono text-[11px] font-semibold tracking-[0.18em] text-white uppercase hover:text-[#ff3b1d]"
            >
              ASHIQ RAHMAN S.
            </button>
            <span className="hidden rounded border border-[#ff3b1d]/40 bg-[#ff3b1d]/10 px-2 py-0.5 font-mono text-[9px] tracking-[0.14em] text-[#ff3b1d] uppercase sm:inline-block">
              CINEMATIC FILM
            </span>
          </div>

          {/* Chapter Scrubber */}
          <nav className="hidden items-center gap-1 xl:flex" aria-label="Film Chapters">
            {CHAPTER_PILLS.map((ch, idx) => {
              const nextTarget = CHAPTER_PILLS[idx + 1]?.target ?? 1.05;
              const isActive = progress >= ch.target - 0.04 && progress < nextTarget - 0.04;
              return (
                <button
                  key={ch.label}
                  type="button"
                  onClick={() => jumpToChapter(ch.target)}
                  className={`rounded-full px-2.5 py-1 font-mono text-[9px] tracking-[0.12em] uppercase transition-colors ${
                    isActive
                      ? "bg-[#ff3b1d] text-white"
                      : "text-zinc-400 hover:bg-white/[0.06] hover:text-white"
                  }`}
                >
                  {ch.label}
                </button>
              );
            })}
          </nav>

          {/* Controls */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleReplayIntro}
              className="inline-flex items-center gap-1 rounded-full border border-white/20 px-2.5 py-1 font-mono text-[10px] tracking-[0.1em] text-zinc-200 uppercase hover:border-white hover:text-white"
              title="Replay DOT -> ! -> I -> ASHIQ -> PORTFOLIO -> HERO opening"
            >
              <RotateCcw size={10} />
              <span className="hidden sm:inline">Replay Intro</span>
            </button>

            <button
              type="button"
              onClick={() => {
                archivePausedRef.current = false;
                setAutoPlay((p) => !p);
              }}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#ff3b1d] px-3.5 py-1 font-mono text-[10px] font-semibold tracking-[0.1em] text-white uppercase hover:bg-[#ff563a]"
              title={`Play concise ~${getTotalDurationLabel("showreel")} cinematic film (manual scroll shows full explanations)`}
            >
              {autoPlay ? <Pause size={10} /> : <Play size={10} />}
              <span className="hidden sm:inline">
                {autoPlay ? "Pause" : "Play Film"}
              </span>
            </button>

            <Link
              href="/production"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/[0.04] px-3 py-1 font-mono text-[10px] tracking-[0.1em] text-zinc-200 uppercase hover:border-[#ff3b1d] hover:text-[#ff3b1d]"
            >
              <Compass size={11} />
              <span className="hidden md:inline">Quick Explore</span>
            </Link>
          </div>
        </div>
      </header>

      {/* ========================================================================
          PINNED 100svh MOVIE SCREEN (1450svh Unified Continuous Timeline)
      ======================================================================== */}
      <div className="relative h-[1450svh] w-full">
        {/* LAYER 1 (z-[1]): Single Opening & Hero PORTFOLIO Wordmark (always behind portrait at z-[2]) */}
        <div
          className="pointer-events-none fixed inset-0 z-[1] flex items-center justify-center"
          style={{ opacity: heroWordmarkOpacity }}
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
              className="absolute font-display text-[clamp(3.2rem,14.5vw,13rem)] leading-none font-extrabold tracking-[-0.05em] text-[#ff3b1d] uppercase opacity-0 [text-shadow:0_0_32px_rgba(255,59,29,0.78)]"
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

        {/* LAYER 2 (z-[2]): Persistent GPU Particle & Portrait World (smoothly faded to 0 during About Me) */}
        <div
          className="pointer-events-none fixed inset-0 z-[2]"
          style={{
            opacity: worldCanvasOpacity,
            visibility: worldCanvasOpacity > 0.005 ? "visible" : "hidden",
          }}
        >
          <AnimaticWorldCanvas stateRef={worldStateRef} onMetrics={() => {}} />
        </div>

        {/* STICKY MOVIE VIEWPORT (z-[10]) */}
        <div className="sticky top-0 z-[10] flex h-[100svh] w-full items-center justify-center overflow-hidden pt-14">
          {/* SCENE 1: Hero Option B Split Identity + Immediate Recruiter Access */}
          <div
            ref={heroMarginsRef}
            className="site-container pointer-events-none absolute inset-x-0 bottom-0 flex flex-col justify-between gap-4 bg-gradient-to-t from-black via-black/95 to-transparent pt-16 pb-10 opacity-0 sm:flex-row sm:items-end sm:pb-12"
            style={{
              opacity: introDone ? heroWordmarkOpacity : undefined,
            }}
          >
            <div>
              <h1 className="font-display text-2xl leading-none font-extrabold tracking-tight text-white uppercase sm:text-4xl">
                ASHIQ RAHMAN S.
              </h1>
              <p className="mt-1.5 font-mono text-[10px] tracking-[0.14em] text-[#ff3b1d] uppercase">
                I QUESTION. I ENGINEER. I BUILD.
              </p>
              <p className="mt-1 font-mono text-[10px] tracking-[0.08em] text-zinc-300 uppercase">
                Founder &amp; CTO · QueueFree Technologies · AI/ML Engineer
              </p>
            </div>
            <div
              className={`flex flex-wrap items-center gap-2 sm:justify-end ${
                introDone && heroWordmarkOpacity > 0.35 ? "pointer-events-auto" : "pointer-events-none"
              }`}
            >
              <Link
                href="/production"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#ff3b1d] px-4 py-2 font-mono text-[10px] font-semibold tracking-[0.12em] text-white uppercase transition-colors hover:bg-[#ff563a]"
              >
                <Compass size={12} />
                Quick Explore
              </Link>
              <a
                href={PORTFOLIO.identity.github}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded-full border border-white/25 bg-black/80 px-3 py-2 font-mono text-[10px] tracking-[0.1em] text-zinc-100 uppercase transition-colors hover:border-white hover:text-white"
              >
                GitHub
                <ArrowUpRight size={11} />
              </a>
              <a
                href={PORTFOLIO.identity.linkedin}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded-full border border-white/25 bg-black/80 px-3 py-2 font-mono text-[10px] tracking-[0.1em] text-zinc-100 uppercase transition-colors hover:border-white hover:text-white"
              >
                LinkedIn
                <ArrowUpRight size={11} />
              </a>
              <button
                type="button"
                onClick={() => jumpToChapter(0.99)}
                className="inline-flex items-center gap-1 rounded-full border border-white/25 bg-black/80 px-3 py-2 font-mono text-[10px] tracking-[0.1em] text-zinc-100 uppercase transition-colors hover:border-[#ff3b1d] hover:text-[#ff3b1d]"
              >
                Contact
              </button>
            </div>
          </div>

          {/* SCENE 1.5: THE ARCHITECTURE OF A MIND — Phase 10.2 Cycles OPTIX 6-Chapter About Me */}
          <div
            className="absolute inset-0 z-[11]"
            style={{
              opacity: aboutOpacity,
              visibility: aboutOpacity > 0.004 ? "visible" : "hidden",
              pointerEvents: aboutOpacity > 0.45 ? "auto" : "none",
            }}
          >
            <AboutMindChapter
              localProgress={aboutLocalProgress}
              preloadActive={perfReady && aboutPreloadActive}
              basePath={aboutRoot}
              maxCache={budgets.memory.aboutMaxCache}
              maxDecodedBytes={budgets.memory.maxDecodedBytes}
              maxCanvasDpr={mobileCanvasDpr}
              targetFps={mobileTargetFps}
            />
          </div>

          {/* SCENE 2: Engineering Mind — Borderless Cinematic Bridge (Vision -> Neural Manifold -> QueueFree) */}
          {mindIntroOpacity > 0.01 && (
            <div
              className="pointer-events-none fixed inset-0 z-[12] flex items-center"
              style={{
                opacity: mindIntroOpacity,
                background:
                  "linear-gradient(90deg, rgba(4,4,6,0.92) 0%, rgba(4,4,6,0.58) 42%, rgba(4,4,6,0.0) 76%)",
              }}
            >
              <div
                className="site-container w-full"
                style={{
                  transform: `translate3d(${mindIntroX}px, 0, 0)`,
                }}
              >
                <div className="relative max-w-xl pl-5 sm:pl-7">
                  {/* Signature Vermilion I Vertical Axis */}
                  <span
                    aria-hidden="true"
                    className="absolute top-1 bottom-1 left-0 w-[3px] bg-[#ff3b1d]"
                    style={{
                      boxShadow: "0 0 22px rgba(255,59,29,0.85)",
                      transform: `scaleY(${mindIntroOpacity})`,
                    }}
                  />
                  <p className="font-mono text-[10px] font-semibold tracking-[0.22em] text-[#ff3b1d] uppercase">
                    03 / FROM MIND TO SYSTEMS
                  </p>
                  <h2 className="text-metallic mt-2 font-display text-4xl leading-[0.94] font-extrabold tracking-tight uppercase sm:text-6xl">
                    {PORTFOLIO.intro.heading}
                  </h2>
                  <p className="mt-4 max-w-md text-sm leading-relaxed text-zinc-200 sm:text-base">
                    {PORTFOLIO.intro.statement}
                  </p>
                  {/* Motivated horizon beam wiping forward into QueueFree */}
                  <div
                    className="mt-6 h-[1px] w-full max-w-xs bg-gradient-to-r from-[#ff3b1d] via-white/60 to-transparent"
                    style={{
                      transformOrigin: "left center",
                      transform: `scaleX(${mindIntroOpacity})`,
                    }}
                  />
                  <p className="mt-3 font-mono text-[9px] tracking-[0.18em] text-zinc-400 uppercase">
                    NEXT → QUEUEFREE TECHNOLOGIES · LIVE OPD ROUTING
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* SCENES 3–9: FULL-VIEWPORT CINEMA STAGE + 3-BEAT EDITORIAL OVERLAY & OPTIONAL SPECS DRAWER */}
          <div
            className="absolute inset-0 z-[15] overflow-hidden pt-14"
            style={{
              opacity: projectStageOpacity,
              pointerEvents: projectStageOpacity > 0.35 ? "auto" : "none",
            }}
          >
            {/* Full-Viewport Visual Stage (100% width & height — zero split-screen card grid) */}
            <div className="relative h-full w-full">
              <UnifiedProjectStage
                stageProgress={projectStageProgress}
                active={projectStageOpacity > 0.02}
                gpuBudget={budgets.gpu}
              />

              {/* v1.1 QueueFree -> ParityX v1 Proof (Token Display Rows -> Bilingual Document Rules) */}
              {(() => {
                const idxF = projectStageProgress * PORTFOLIO.projects.length;
                const bridgePreload = idxF >= 0.15 && idxF <= 1.85;
                const bridgeVisible = idxF >= 0.88 && idxF <= 1.12;
                const bridgeProgress = clamp01((idxF - 0.88) / (1.12 - 0.88));
                return (
                  <TransitionBridgeOverlay
                    key={`${bridgeRoot}/queuefree-parityx-v1-1080p`}
                    basePath={`${bridgeRoot}/queuefree-parityx-v1-1080p`}
                    frameCount={90}
                    progress={bridgeProgress}
                    visible={bridgeVisible}
                    preload={perfReady && bridgePreload}
                    maxCache={budgets.memory.maxCachePerBridge}
                    maxDecodedBytes={budgets.memory.maxDecodedBytes}
                    maxConcurrentRequests={budgets.network.maxConcurrentRequests}
                    prefetchOffsets={budgets.network.prefetchOffsets}
                    maxCanvasDpr={mobileCanvasDpr}
                    targetFps={mobileTargetFps}
                  />
                );
              })()}

              {/* v1.1 Approved Frozen Blender Cycles Document-to-Document Match Cut (ParityX -> LoanTrack) */}
              {(() => {
                const idxF = projectStageProgress * PORTFOLIO.projects.length;
                const bridgePreload = idxF >= 1.15 && idxF <= 2.85;
                const bridgeVisible = idxF >= 1.88 && idxF <= 2.12;
                const bridgeProgress = clamp01((idxF - 1.88) / (2.12 - 1.88));
                return (
                  <TransitionBridgeOverlay
                    key={`${bridgeRoot}/parityx-loantrack-v4`}
                    basePath={`${bridgeRoot}/parityx-loantrack-v4`}
                    frameCount={60}
                    progress={bridgeProgress}
                    visible={bridgeVisible}
                    preload={perfReady && bridgePreload}
                    maxCache={budgets.memory.maxCachePerBridge}
                    maxDecodedBytes={budgets.memory.maxDecodedBytes}
                    maxConcurrentRequests={budgets.network.maxConcurrentRequests}
                    prefetchOffsets={budgets.network.prefetchOffsets}
                    maxCanvasDpr={mobileCanvasDpr}
                    targetFps={mobileTargetFps}
                  />
                );
              })()}

              {/* v1.1 Frozen LoanTrack -> TurbofanGuard v2 1080p (Chord-Clipped Laser Sweep on Blade Contours) */}
              {(() => {
                const idxF = projectStageProgress * PORTFOLIO.projects.length;
                const bridgePreload = idxF >= 2.15 && idxF <= 3.85;
                const bridgeVisible = idxF >= 2.88 && idxF <= 3.12;
                const bridgeProgress = clamp01((idxF - 2.88) / (3.12 - 2.88));
                return (
                  <TransitionBridgeOverlay
                    key={`${bridgeRoot}/loantrack-turbofan-v2-1080p`}
                    basePath={`${bridgeRoot}/loantrack-turbofan-v2-1080p`}
                    frameCount={90}
                    progress={bridgeProgress}
                    visible={bridgeVisible}
                    preload={perfReady && bridgePreload}
                    maxCache={budgets.memory.maxCachePerBridge}
                    maxDecodedBytes={budgets.memory.maxDecodedBytes}
                    maxConcurrentRequests={budgets.network.maxConcurrentRequests}
                    prefetchOffsets={budgets.network.prefetchOffsets}
                    maxCanvasDpr={mobileCanvasDpr}
                    targetFps={mobileTargetFps}
                  />
                );
              })()}

              {/* v1.1 Frozen TurbofanGuard -> ReadLips v2 1080p (Precision Aerospace Landmarks -> Sculpted Lips) */}
              {(() => {
                const idxF = projectStageProgress * PORTFOLIO.projects.length;
                const bridgePreload = idxF >= 3.15 && idxF <= 4.85;
                const bridgeVisible = idxF >= 3.88 && idxF <= 4.12;
                const bridgeProgress = clamp01((idxF - 3.88) / (4.12 - 3.88));
                return (
                  <TransitionBridgeOverlay
                    key={`${bridgeRoot}/turbofan-readlips-v2-1080p`}
                    basePath={`${bridgeRoot}/turbofan-readlips-v2-1080p`}
                    frameCount={90}
                    progress={bridgeProgress}
                    visible={bridgeVisible}
                    preload={perfReady && bridgePreload}
                    maxCache={budgets.memory.maxCachePerBridge}
                    maxDecodedBytes={budgets.memory.maxDecodedBytes}
                    maxConcurrentRequests={budgets.network.maxConcurrentRequests}
                    prefetchOffsets={budgets.network.prefetchOffsets}
                    maxCanvasDpr={mobileCanvasDpr}
                    targetFps={mobileTargetFps}
                  />
                );
              })()}

              {/* v1.1 ReadLips -> FoodBiz AI v1 Proof (Visual Speech Feature Tracks -> FSSAI Decision Panels) */}
              {(() => {
                const idxF = projectStageProgress * PORTFOLIO.projects.length;
                const bridgePreload = idxF >= 4.15 && idxF <= 5.85;
                const bridgeVisible = idxF >= 4.88 && idxF <= 5.12;
                const bridgeProgress = clamp01((idxF - 4.88) / (5.12 - 4.88));
                return (
                  <TransitionBridgeOverlay
                    key={`${bridgeRoot}/readlips-foodbiz-v2-1080p`}
                    basePath={`${bridgeRoot}/readlips-foodbiz-v2-1080p`}
                    frameCount={90}
                    progress={bridgeProgress}
                    visible={bridgeVisible}
                    preload={perfReady && bridgePreload}
                    maxCache={budgets.memory.maxCachePerBridge}
                    maxDecodedBytes={budgets.memory.maxDecodedBytes}
                    maxConcurrentRequests={budgets.network.maxConcurrentRequests}
                    prefetchOffsets={budgets.network.prefetchOffsets}
                    maxCanvasDpr={mobileCanvasDpr}
                    targetFps={mobileTargetFps}
                  />
                );
              })()}

              {/* v1.1 Frozen FoodBiz AI -> OrganBridge v2 1080p (FSSAI Glass Panels -> Nocturnal Urban Corridor) */}
              {(() => {
                const idxF = projectStageProgress * PORTFOLIO.projects.length;
                const bridgePreload = idxF >= 5.15 && idxF <= 6.85;
                const bridgeVisible = idxF >= 5.88 && idxF <= 6.12;
                const bridgeProgress = clamp01((idxF - 5.88) / (6.12 - 5.88));
                return (
                  <TransitionBridgeOverlay
                    key={`${bridgeRoot}/foodbiz-organbridge-v2-1080p`}
                    basePath={`${bridgeRoot}/foodbiz-organbridge-v2-1080p`}
                    frameCount={90}
                    progress={bridgeProgress}
                    visible={bridgeVisible}
                    preload={perfReady && bridgePreload}
                    maxCache={budgets.memory.maxCachePerBridge}
                    maxDecodedBytes={budgets.memory.maxDecodedBytes}
                    maxConcurrentRequests={budgets.network.maxConcurrentRequests}
                    prefetchOffsets={budgets.network.prefetchOffsets}
                    maxCanvasDpr={mobileCanvasDpr}
                    targetFps={mobileTargetFps}
                  />
                );
              })()}

              {/* Stronger Cinematic Bottom Scrim for High-Contrast Editorial Readability */}
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-80 bg-gradient-to-t from-black via-black/90 to-transparent" />

              {/* Prominent Documentary Lower-Third Typography + 4-Beat Progress Rail */}
              {(() => {
                const study = CASE_STUDIES[activeProject.id] ?? CASE_STUDIES.queuefree;
                const localBeat = (projectStageProgress * PORTFOLIO.projects.length) % 1;
                const beatIdx = Math.min(3, Math.floor(localBeat * 4));
                const beat = study.beats[beatIdx];
                // Beat copy eases cleanly between beats while project name stays pinned visible at opacity 1 throughout
                const withinBeat = (localBeat * 4) % 1;
                const beatCopyOpacity =
                  smoothstep(0.03, 0.11, withinBeat) * (1 - smoothstep(0.90, 0.98, withinBeat));

                // Delay outgoing/incoming lower-third typography across the ParityX->LoanTrack Blender bridge
                const idxF = projectStageProgress * PORTFOLIO.projects.length;
                const bridgeTitleHide = idxF >= 1.88 && idxF <= 2.11 ? 0 : 1;

                return (
                  <div
                    className="site-container pointer-events-none absolute inset-x-0 bottom-7 z-[18] flex flex-col gap-3.5 transition-opacity duration-200 sm:bottom-10"
                    style={{ opacity: bridgeTitleHide }}
                  >
                    {/* Persistent Project Identity Row (always visible across all 4 narrative beats) */}
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span
                        className="font-display text-lg font-extrabold tracking-tight uppercase sm:text-2xl"
                        style={{ color: study.accentHex }}
                      >
                        {activeProject.titlePrimary}
                      </span>
                      <span className="h-1 w-1 rounded-full bg-white/40" aria-hidden="true" />
                      <span className="font-mono text-[10px] font-semibold tracking-[0.16em] text-zinc-200 uppercase">
                        {beat.label}
                      </span>
                      <span className="rounded-full border border-white/20 bg-black/80 px-2.5 py-0.5 font-mono text-[9px] tracking-[0.12em] text-zinc-200 uppercase">
                        {study.statusTag}
                      </span>
                    </div>

                    {/* Top Row: Beat Headline + Body + Actions */}
                    <div
                      className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end"
                      style={{ opacity: beatCopyOpacity }}
                    >
                      <div className="pointer-events-auto max-w-3xl">
                        <h2 className="mt-0.5 font-display text-3xl leading-[0.98] font-extrabold tracking-tight text-white sm:text-5xl">
                          {beat.headline}
                        </h2>
                        {/* Concise editorial headline during Play Film; full documentary explanations & bullets on manual scroll / pause */}
                        {!autoPlay && (
                          <>
                            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-zinc-200 sm:text-base">
                              {beat.body}
                            </p>
                            {beat.bullets && (
                              <div className="mt-2.5 flex flex-wrap gap-2">
                                {beat.bullets.map((b) => (
                                  <span
                                    key={b}
                                    className="rounded border border-white/20 bg-black/75 px-2.5 py-1 font-mono text-[10px] text-zinc-100"
                                  >
                                    {b}
                                  </span>
                                ))}
                              </div>
                            )}
                          </>
                        )}
                      </div>

                      <div className="pointer-events-auto flex shrink-0 flex-wrap items-center gap-2.5">
                        {activeProject.liveUrl && (
                          <a
                            href={activeProject.liveUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 font-mono text-[10px] font-semibold tracking-[0.12em] text-white uppercase hover:opacity-90"
                            style={{ backgroundColor: study.accentHex }}
                          >
                            Visit Live
                            <ArrowUpRight size={12} />
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => openCaseStudy(activeProject.id)}
                          className="inline-flex items-center gap-1.5 rounded-full border border-white/35 bg-black/85 px-4 py-2 font-mono text-[10px] font-semibold tracking-[0.12em] text-white uppercase backdrop-blur-md transition-colors hover:border-[#ff3b1d] hover:text-[#ff3b1d]"
                        >
                          Explore Case Study
                          <ArrowUpRight size={12} />
                        </button>
                      </div>
                    </div>

                    {/* Clean Horizontal 01 ━━━ 02 ━━━ 03 ━━━ 04 Progress Rail */}
                    <div className="grid max-w-2xl grid-cols-4 gap-3 pt-1">
                      {study.beats.map((b, i) => {
                        const activeBeat = i <= beatIdx;
                        return (
                          <div key={b.step} className="space-y-1">
                            <div
                              className="h-[2px] w-full rounded-full transition-colors duration-300"
                              style={{
                                backgroundColor: activeBeat
                                  ? study.accentHex
                                  : "rgba(255,255,255,0.22)",
                              }}
                            />
                            <p
                              className={`font-mono text-[9px] tracking-[0.12em] uppercase ${
                                i === beatIdx ? "font-semibold text-white" : "text-zinc-500"
                              }`}
                            >
                              {b.step} · {b.label.replace("THE ", "").replace("OUTCOME & ", "")}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}

              {/* Removed inline modal mount — rendered globally below */}
            </div>
          </div>

          {/* SCENE 10: ACT IV — Cinematic Timeline Journey */}
          {journeyOpacity > 0.01 && (
            <div
              className="site-container absolute inset-0 z-[18] flex items-center overflow-y-auto pt-16 pb-6"
              style={{
                opacity: journeyOpacity,
                pointerEvents: journeyOpacity > 0.45 ? "auto" : "none",
              }}
            >
              <div className="w-full py-6">
                <div className="mb-8 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
                  <div>
                    <p className="font-mono text-[10px] tracking-[0.18em] text-[#ff3b1d] uppercase">
                      ACT IV // {PORTFOLIO.journey.eyebrow}
                    </p>
                    <h2 className="text-metallic mt-1 font-display text-3xl font-extrabold uppercase sm:text-5xl">
                      {PORTFOLIO.journey.heading}
                    </h2>
                  </div>
                  <span className="inline-flex items-center gap-1.5 font-mono text-[10px] tracking-[0.14em] text-zinc-400 uppercase">
                    <Layers size={12} className="text-[#ff3b1d]" />
                    ENGINEERING TIMELINE
                  </span>
                </div>

                {/* Horizontal / Vertical Spine Timeline instead of a résumé table */}
                <div className="relative pl-6 sm:pl-8">
                  <div className="absolute top-2 bottom-2 left-1.5 w-[1px] bg-gradient-to-b from-[#ff3b1d] via-white/25 to-transparent" />
                  <div className="space-y-6">
                    {PORTFOLIO.journey.items.map((item) => (
                      <div key={`${item.period}-${item.org}`} className="relative">
                        <span className="absolute top-1.5 -left-[22px] h-2.5 w-2.5 rounded-full border border-[#ff3b1d] bg-black sm:-left-[30px]" />
                        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                          <span className="font-mono text-[11px] tracking-[0.14em] text-[#ff3b1d] uppercase">
                            {item.period}
                          </span>
                          <h3 className="font-display text-lg font-bold text-white sm:text-xl">
                            {item.role}
                          </h3>
                          <span className="font-mono text-[10px] text-zinc-400 uppercase">
                            · {item.org}
                          </span>
                        </div>
                        <p className="mt-1 max-w-3xl text-xs leading-relaxed text-zinc-400 sm:text-sm">
                          {item.detail}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* SCENE 11: ACT V — COMPLETE ENGINEERING ARCHIVE (Replaces brick-breaker Playground) */}
          {playOpacity > 0.01 && (
            <div
              className="absolute inset-0 z-[19] flex items-center justify-center bg-[#050507]/98 pt-14"
              onPointerDown={() => {
                if (autoPlay) setAutoPlay(false);
              }}
              onFocusCapture={() => {
                if (autoPlay) setAutoPlay(false);
              }}
              style={{
                opacity: playOpacity,
                pointerEvents: playOpacity > 0.45 ? "auto" : "none",
              }}
            >
              <EngineeringArchive onOpenCaseStudy={(id) => openCaseStudy(id)} />
            </div>
          )}

          {/* SCENE 12: ACT VI — Minimal 4-Beat Identity Loop: Standalone Vermilion I -> ASH[I]Q RAHMAN S. -> Philosophy & Contact */}
          {finaleOpacity > 0.01 && (() => {
            const fp = clamp01((progress - 0.956) / (1.0 - 0.956));
            // Beat 1 (0..0.32): Standalone I settles cleanly from monumental scale to exact typography scale
            const iScale = 1 + (1 - smoothstep(0.0, 0.36, fp)) * 1.15;
            // Beat 2 (0.28..0.56): Flanking ASH / Q mask open smoothly around the EXACT same vermilion I
            const nameReveal = smoothstep(0.28, 0.58, fp);
            // Beat 3 (0.50..0.76): RAHMAN S. joins & philosophy reveals cleanly
            const surnameReveal = smoothstep(0.46, 0.72, fp);
            // Beat 4 (0.64..0.90): Headline + Contact CTAs lock in and hold indefinitely
            const ctaReveal = smoothstep(0.60, 0.86, fp);

            return (
              <div
                className="site-container absolute inset-0 z-[20] flex flex-col justify-center pt-14"
                style={{
                  opacity: finaleOpacity,
                  pointerEvents: finaleOpacity > 0.45 ? "auto" : "none",
                }}
              >
                <div className="w-full">
                  <p
                    className="font-mono text-[10px] tracking-[0.24em] text-zinc-400 uppercase"
                    style={{ opacity: ctaReveal }}
                  >
                    I QUESTION. I ENGINEER. I BUILD.
                  </p>

                  {/* Single Continuous Vermilion I becoming the exact I inside ASHIQ RAHMAN S. (ZERO duplication) */}
                  <h2 className="mt-3 flex flex-wrap items-baseline font-display text-[clamp(2.5rem,7.2vw,6.4rem)] leading-[0.92] font-extrabold tracking-[-0.04em] uppercase">
                    <span className="inline-flex overflow-hidden">
                      <span
                        className="text-metallic inline-block"
                        style={{
                          opacity: nameReveal,
                          transform: `translate3d(${(1 - nameReveal) * 28}%, 0, 0)`,
                          clipPath: `inset(0 0 0 ${(1 - nameReveal) * 100}%)`,
                        }}
                      >
                        ASH
                      </span>
                      <span
                        className="inline-block text-[#ff3b1d]"
                        style={{
                          transform: `scale(${iScale})`,
                          transformOrigin: "center bottom",
                        }}
                      >
                        I
                      </span>
                      <span
                        className="text-metallic inline-block"
                        style={{
                          opacity: nameReveal,
                          transform: `translate3d(${(1 - nameReveal) * -28}%, 0, 0)`,
                          clipPath: `inset(0 ${(1 - nameReveal) * 100}% 0 0)`,
                        }}
                      >
                        Q
                      </span>
                    </span>
                    <span
                      className="text-metallic ml-3 inline-block sm:ml-5"
                      style={{
                        opacity: surnameReveal,
                        transform: `translate3d(0, ${(1 - surnameReveal) * 22}px, 0)`,
                      }}
                    >
                      RAHMAN S.
                    </span>
                  </h2>

                  <p
                    className="mt-4 font-display text-xl font-bold tracking-tight text-white uppercase sm:text-3xl"
                    style={{
                      opacity: ctaReveal,
                      transform: `translate3d(0, ${(1 - ctaReveal) * 16}px, 0)`,
                    }}
                  >
                    LET&apos;S BUILD WHAT&apos;S NEXT.
                  </p>

                  <p
                    className="mt-3 max-w-xl text-sm leading-relaxed text-zinc-300 sm:text-base"
                    style={{ opacity: ctaReveal }}
                  >
                    {PORTFOLIO.contact.description}
                  </p>

                  <div
                    className="mt-8 flex flex-wrap items-center gap-3"
                    style={{
                      opacity: ctaReveal,
                      transform: `translate3d(0, ${(1 - ctaReveal) * 14}px, 0)`,
                    }}
                  >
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
                    <button
                      type="button"
                      onClick={() => jumpToChapter(0)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-4 py-3 font-mono text-xs tracking-[0.12em] text-zinc-400 uppercase hover:border-white hover:text-white"
                    >
                      Back to top
                      <ArrowUp size={13} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Bottom-Right Scroll Cue (Hidden during opening intro) */}
          <div
            className={`pointer-events-none fixed right-5 bottom-4 z-30 hidden items-center gap-2 rounded-full border border-white/15 bg-black/85 px-3 py-1.5 font-mono text-[9px] tracking-[0.14em] text-zinc-400 uppercase transition-opacity duration-500 sm:flex ${
              introDone ? "opacity-100" : "opacity-0"
            }`}
          >
            <Film size={10} className="text-[#ff3b1d]" />
            <span>
              {progress < 0.03
                ? "SCROLL TO ENTER"
                : progress < 0.215
                  ? "ABOUT ME · SIX CHAPTERS"
                  : progress < 0.268
                    ? "NEURAL MANIFOLD → HOSPITAL MORPH"
                    : progress < 0.84
                      ? "ENGINEERING SHOWCASES"
                      : "ENGINEERING ARCHIVE & FINALE"}
            </span>
          </div>
        </div>
      </div>

      <PerfDebugHud
        chapterLabel={getSegmentAt(progress).id.toUpperCase()}
        progress={progress}
        gpuTier={budgets.gpu.tier}
        netTier={budgets.network.tier}
        assetTier={budgets.network.assetTier}
        targetFps={mobileTargetFps}
      />

      {/* Global Case Study Modal (Accessible for ALL 15 projects from both 3D chapters & Engineering Archive) */}
      {caseStudyOpen && (() => {
        const targetId = modalProjectId ?? activeProject.id;
        const flagshipProj = PORTFOLIO.projects.find((p) => p.id === targetId);
        if (flagshipProj) {
          return (
            <CaseStudyModal
              project={flagshipProj}
              study={CASE_STUDIES[flagshipProj.id] ?? CASE_STUDIES.queuefree}
              onClose={closeCaseStudy}
            />
          );
        }
        const arch = ENGINEERING_ARCHIVE.find((a) => a.id === targetId);
        if (!arch) return null;
        const synthStudy: ProjectCaseStudy = {
          id: arch.id,
          accentHex: "#FF3B1D",
          statusTag: arch.status.toUpperCase(),
          statusKind:
            arch.visibility === "Live Product"
              ? "live"
              : arch.category === "Research" || arch.category === "LLM & Agents"
                ? "research"
                : "concept",
          beats: [
            { step: "01", label: "THE PROBLEM", headline: arch.title, body: arch.summary },
            { step: "02", label: "THE SOLUTION", headline: arch.domain, body: arch.summary },
            { step: "03", label: "THE ENGINEERING", headline: "Core Stack", body: arch.stack.join(" · ") },
            { step: "04", label: "OUTCOME & ROLE", headline: arch.status, body: arch.contribution ?? "Individual engineering project." },
          ],
          problemStatement: arch.summary,
          motivation: `Built to expand hands-on depth across ${arch.domain}.`,
          solutionSummary: arch.summary,
          architecturePipeline: arch.architecture ?? arch.highlights,
          algorithmsAndTech: arch.stack,
          myContribution: arch.contribution ?? "Designed, engineered, and documented the project implementation.",
          verifiedOutcome: `${arch.status}${arch.githubUrl ? " — source available on public GitHub." : "."}`,
          challengesAndLimitations: [
            arch.visibility === "Private"
              ? "Private repository — confidential implementation details and internal code are intentionally omitted."
              : "See the linked repository README for full setup notes, experimental conditions, and current limitations.",
          ],
          liveUrl: arch.liveUrl,
          repoUrl: arch.githubUrl,
          note: "Curated from GitHub profile ASHIQ-003 and accessible local project documentation.",
        };
        return (
          <CaseStudyModal
            project={{
              id: arch.id,
              index: "ARCHIVE",
              category: arch.category.toUpperCase(),
              titlePrimary: arch.title,
              subtitle: arch.domain,
              description: arch.summary,
              highlights: arch.highlights,
              stack: arch.stack,
              visualType: "queuefree",
              liveUrl: arch.liveUrl,
              repoUrl: arch.githubUrl,
            }}
            study={synthStudy}
            onClose={closeCaseStudy}
          />
        );
      })()}
    </div>
  );
}
