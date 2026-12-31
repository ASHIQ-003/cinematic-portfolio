"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Pause, Play, RotateCcw } from "lucide-react";
import { AboutMindSequence } from "@/components/about-lab/AboutMindSequence";

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smoothstep = (e0: number, e1: number, x: number) => {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};

const TOTAL_FRAMES = 720;
const DURATION_SECONDS = 30.0;
const MAX_CACHE = 12;

interface ChapterSpec {
  id: string;
  navLabel: string;
  eyebrow: string;
  title: string;
  body: string;
  start: number;
  end: number;
  jump: number;
  layout: "lower-left" | "right-mid" | "top-left" | "lower-wide" | "center-left" | "centered";
}

const CHAPTERS: ChapterSpec[] = [
  {
    id: "human",
    navLabel: "01",
    eyebrow: "01 / 06 · THE HUMAN",
    title: "I see problems differently.",
    body: "A curious engineer, researcher, and founder from Chennai, driven by the desire to understand how things work.",
    start: 0 / TOTAL_FRAMES,
    end: 120 / TOTAL_FRAMES,
    jump: 60 / TOTAL_FRAMES,
    layout: "lower-left",
  },
  {
    id: "intelligence",
    navLabel: "02",
    eyebrow: "02 / 06 · THE INTELLIGENCE",
    title: "I engineer intelligence.",
    body: "Machine learning, deep learning, computer vision, natural language processing, LLMs, and autonomous agent systems.",
    start: 120 / TOTAL_FRAMES,
    end: 252 / TOTAL_FRAMES,
    jump: 185 / TOTAL_FRAMES,
    layout: "right-mid",
  },
  {
    id: "builder",
    navLabel: "03",
    eyebrow: "03 / 06 · THE BUILDER",
    title: "I turn complexity into systems.",
    body: "Full-stack development, software architecture, cybersecurity, and resilient infrastructure built from first principles.",
    start: 252 / TOTAL_FRAMES,
    end: 384 / TOTAL_FRAMES,
    jump: 315 / TOTAL_FRAMES,
    layout: "top-left",
  },
  {
    id: "researcher",
    navLabel: "04",
    eyebrow: "04 / 06 · THE RESEARCHER",
    title: "I question. Experiment. Validate.",
    body: "Rigorous experimentation, analytical modeling, and disciplined validation — testing assumptions until the evidence holds.",
    start: 384 / TOTAL_FRAMES,
    end: 504 / TOTAL_FRAMES,
    jump: 440 / TOTAL_FRAMES,
    layout: "lower-wide",
  },
  {
    id: "founder",
    navLabel: "05",
    eyebrow: "05 / 06 · THE FOUNDER",
    title: "I build beyond the prototype.",
    body: "Product thinking, technical leadership, and entrepreneurship — carrying ideas from initial insight to working systems.",
    start: 504 / TOTAL_FRAMES,
    end: 612 / TOTAL_FRAMES,
    jump: 555 / TOTAL_FRAMES,
    layout: "center-left",
  },
  {
    id: "vision",
    navLabel: "06",
    eyebrow: "06 / 06 · THE VISION",
    title: "I want to build what matters.",
    body: "Intelligent, reliable technology shaped by curiosity, discipline, and lasting real-world impact.",
    start: 612 / TOTAL_FRAMES,
    end: 1.0,
    jump: 668 / TOTAL_FRAMES,
    layout: "centered",
  },
];

const SEAMS = [
  120 / TOTAL_FRAMES,
  252 / TOTAL_FRAMES,
  384 / TOTAL_FRAMES,
  504 / TOTAL_FRAMES,
  612 / TOTAL_FRAMES,
];

function chapterWeight(ch: ChapterSpec, p: number): number {
  const fadeIn = ch.start === 0 ? 1 : smoothstep(ch.start + 0.004, ch.start + 0.024, p);
  const fadeOut = ch.end >= 1 ? 1 : 1 - smoothstep(ch.end - 0.024, ch.end - 0.004, p);
  return fadeIn * fadeOut;
}

export default function AboutLabPage() {
  const [progress, setProgress] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [meta, setMeta] = useState({ cached: 0, total: TOTAL_FRAMES, frame: 0 });

  useEffect(() => {
    const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (!mq) return;
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    const onScroll = () => {
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      setProgress(clamp01(window.scrollY / max));
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!playing || reducedMotion) return;
    let raf = 0;
    let last = performance.now();
    const step = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const next = window.scrollY + (max / DURATION_SECONDS) * dt;
      if (next >= max) {
        window.scrollTo(0, max);
        setPlaying(false);
        return;
      }
      window.scrollTo(0, next);
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [playing, reducedMotion]);

  const jumpTo = (target: number) => {
    setPlaying(false);
    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    window.scrollTo({
      top: max * target,
      behavior: reducedMotion ? "auto" : "smooth",
    });
  };

  // Signature vermilion "I" vertical match-cut pulse across chapter seams
  let bridge = 0;
  for (const seam of SEAMS) {
    const d = Math.abs(progress - seam);
    if (d < 0.024) {
      const v = Math.cos((d / 0.024) * (Math.PI * 0.5));
      if (v > bridge) bridge = v;
    }
  }

  const activeChapter =
    CHAPTERS.find((c) => progress >= c.start && progress < c.end) ?? CHAPTERS[CHAPTERS.length - 1];

  return (
    <div className="relative min-h-[1200svh] bg-[#040406] text-white">
      {/* Persistent 1080p Native 24 FPS Cycles Canvas */}
      <div className="fixed inset-0 z-0">
        <AboutMindSequence
          progress={progress}
          frameCount={TOTAL_FRAMES}
          maxCache={MAX_CACHE}
          onStats={(cached, total, frame) => setMeta({ cached, total, frame })}
        />
      </div>

      {/* Signature Vermilion "I" Vertical Match-Cut Bridge */}
      {bridge > 0.02 && (
        <div
          className="pointer-events-none fixed inset-y-0 left-1/2 z-15 w-[3px] -translate-x-1/2 bg-[#ff3b1d]"
          style={{
            opacity: bridge * 0.85,
            boxShadow: "0 0 28px rgba(255,59,29,0.85)",
            transform: `translate3d(-50%, 0, 0) scaleY(${0.35 + bridge * 0.7})`,
          }}
        />
      )}

      {/* Subtle directional readability scrims */}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-10 h-64 bg-gradient-to-t from-black via-black/75 to-transparent" />
      <div className="pointer-events-none fixed inset-x-0 top-0 z-10 h-32 bg-gradient-to-b from-black/80 to-transparent" />

      {/* Minimal Top Bar */}
      <header className="fixed inset-x-0 top-0 z-40 border-b border-white/10 bg-black/75 backdrop-blur-md">
        <div className="site-container flex h-14 items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              href="/cinematic"
              className="inline-flex items-center gap-1.5 font-mono text-[10px] tracking-[0.12em] text-zinc-300 uppercase hover:text-[#ff3b1d]"
            >
              <ArrowLeft size={12} />
              /cinematic
            </Link>
            <span className="hidden rounded border border-[#ff3b1d]/40 bg-[#ff3b1d]/10 px-2 py-0.5 font-mono text-[9px] tracking-[0.14em] text-[#ff3b1d] uppercase md:inline-block">
              PHASE 10.2 · 1080P · 24 FPS
            </span>
          </div>

          <nav className="hidden items-center gap-1 sm:flex" aria-label="Chapter jumps">
            {CHAPTERS.map((s) => {
              const isActive = activeChapter.id === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => jumpTo(s.jump)}
                  className={`rounded-full px-2.5 py-1 font-mono text-[9px] tracking-[0.12em] uppercase transition-colors ${
                    isActive
                      ? "bg-[#ff3b1d]/20 text-[#ff3b1d]"
                      : "text-zinc-400 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  {s.navLabel}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => jumpTo(0)}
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
              {playing ? "Pause" : "Play 30s Film"}
            </button>
          </div>
        </div>
        <div className="h-[2px] w-full bg-white/10">
          <div className="h-full bg-[#ff3b1d]" style={{ width: `${(progress * 100).toFixed(2)}%` }} />
        </div>
      </header>

      {/* Varied Expressive Kinetic Typography Overlay */}
      <div className="pointer-events-none fixed inset-0 z-20">
        {CHAPTERS.map((ch) => {
          const w = chapterWeight(ch, progress);
          if (w <= 0.01) return null;

          let containerClass = "bottom-12 left-0 right-0 sm:bottom-16";
          let innerClass = "max-w-xl";
          let transform = `translate3d(${(1 - w) * -28}px, ${(1 - w) * 18}px, 0) scale(${0.96 + w * 0.04})`;
          let clipPath = `inset(0 ${(1 - w) * 12}% 0 0)`;
          let titleClass = "text-4xl sm:text-6xl";
          let titleColorClass = "text-metallic";

          if (ch.layout === "right-mid") {
            containerClass = "bottom-14 left-0 right-0 sm:bottom-20";
            innerClass = "ml-auto max-w-xl text-right";
            transform = `translate3d(${(1 - w) * 28}px, ${(1 - w) * 16}px, 0) scale(${0.96 + w * 0.04})`;
            clipPath = `inset(0 0 0 ${(1 - w) * 12}%)`;
          } else if (ch.layout === "top-left") {
            containerClass = "top-20 left-0 right-0 sm:top-24";
            innerClass = "relative z-10 max-w-xl [text-shadow:0_8px_32px_rgba(0,0,0,0.98),0_2px_8px_rgba(0,0,0,0.95)]";
            titleColorClass = "text-white";
            transform = `translate3d(0, ${(1 - w) * -20}px, 0) scale(${0.97 + w * 0.03})`;
            clipPath = `inset(0 0 ${(1 - w) * 14}% 0)`;
          } else if (ch.layout === "lower-wide") {
            containerClass = "bottom-12 left-0 right-0 sm:bottom-16";
            innerClass = "max-w-3xl [text-shadow:0_6px_28px_rgba(0,0,0,0.92)]";
            transform = `translate3d(${(1 - w) * -22}px, ${(1 - w) * 14}px, 0)`;
            clipPath = `inset(0 ${(1 - w) * 10}% 0 0)`;
            titleClass = "text-4xl sm:text-6xl lg:text-7xl";
          } else if (ch.layout === "center-left") {
            containerClass = "top-1/2 -translate-y-1/2 left-0 right-0";
            innerClass = "relative z-10 max-w-lg [text-shadow:0_6px_28px_rgba(0,0,0,0.95)]";
            transform = `translate3d(${(1 - w) * -24}px, 0, 0) scale(${0.97 + w * 0.03})`;
            clipPath = `inset(0 ${(1 - w) * 12}% 0 0)`;
          } else if (ch.layout === "centered") {
            containerClass = "inset-0 flex items-center justify-center";
            innerClass = "relative z-10 mx-auto max-w-3xl text-center px-4 [text-shadow:0_8px_36px_rgba(0,0,0,0.98)]";
            transform = `translate3d(0, ${(1 - w) * 22}px, 0) scale(${0.94 + w * 0.06})`;
            clipPath = "inset(0 0 0 0)";
            titleClass = "text-5xl sm:text-7xl lg:text-8xl";
          }

          return (
            <div key={ch.id} className={`fixed ${containerClass}`}>
              {ch.layout === "top-left" && (
                <div
                  className="pointer-events-none absolute -top-28 -left-8 h-[420px] w-[min(96vw,840px)]"
                  style={{
                    opacity: w,
                    background:
                      "radial-gradient(ellipse at top left, rgba(2,2,4,0.96) 0%, rgba(2,2,4,0.82) 44%, rgba(2,2,4,0.34) 68%, transparent 86%)",
                  }}
                />
              )}
              {ch.layout === "center-left" && (
                <div
                  className="pointer-events-none absolute inset-y-0 left-0 w-[min(85vw,620px)]"
                  style={{
                    opacity: w,
                    background:
                      "radial-gradient(ellipse at left center, rgba(4,4,6,0.82) 0%, rgba(4,4,6,0.45) 52%, transparent 78%)",
                  }}
                />
              )}
              {ch.layout === "centered" && (
                <div
                  className="pointer-events-none absolute inset-0"
                  style={{
                    opacity: w,
                    background:
                      "radial-gradient(ellipse 52% 38% at 50% 50%, rgba(4,4,6,0.88) 0%, rgba(4,4,6,0.56) 52%, transparent 80%)",
                  }}
                />
              )}
              <div className="site-container relative z-10">
                <div
                  className={innerClass}
                  style={{ opacity: w, transform, clipPath }}
                >
                  <p className="font-mono text-[10px] font-semibold tracking-[0.22em] text-[#ff3b1d] uppercase">
                    {ch.eyebrow}
                  </p>
                  <h2
                    className={`${titleColorClass} mt-1.5 font-display leading-[0.94] font-extrabold tracking-tight uppercase ${titleClass}`}
                  >
                    {ch.title}
                  </h2>
                  <p className="mt-3 text-sm leading-relaxed text-zinc-200 sm:text-base">
                    {ch.body}
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Discrete Runtime Memory & Frame Telemetry */}
      <div className="pointer-events-none fixed right-4 bottom-4 z-30 rounded border border-white/15 bg-black/80 px-2.5 py-1 font-mono text-[9px] tracking-[0.12em] text-zinc-300 uppercase">
        1080P · 24 FPS · FRAME {String(Math.max(0, meta.frame) + 1).padStart(4, "0")}/{meta.total} · LRU {meta.cached}/{MAX_CACHE} (~{Math.round(meta.cached * 8.29)} MB)
      </div>
    </div>
  );
}
